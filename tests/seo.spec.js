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
    'about.htm': 'about-the-mortgage-buyer.html',
    'benefits.htm': 'note-sale-benefits.html',
    'benefits_selling_mortgage.html': 'note-sale-benefits.html',
    'creating-mortgage-investment.html': 'create-a-mortgage-note.html',
    'creating.htm': 'create-a-mortgage-note.html',
    'creating_mortgage_investment.html': 'create-a-mortgage-note.html',
    'financing/closing.html': 'owner-mortgage-financing.html',
    'facts.htm': 'note-sale-benefits.html',
    'financing/ownerfinance.html': 'owner-mortgage-financing.html',
    'highest_mortgage_price.html': 'receive-top-dollar.html',
    'financing/suggestions.html': 'owner-mortgage-financing.html',
    'index.htm': '',
    'just_mortgage_buyer_facts.html': 'note-sale-benefits.html',
    'justthefacts.htm': 'note-sale-benefits.html',
    'highest.htm': 'receive-top-dollar.html',
    'mortgage-note-quote.html': 'mortgage-note-offer.html',
    'options_selling_mortgage.html': 'note-sale-options.html',
    'options.htm': 'note-sale-options.html',
    'owner.htm': 'owner-mortgage-financing.html',
    'partial_purchase_option.html': 'note-sale-options.html',
    'protect.htm': 'protect-mortgage-investment.html',
    'protection/protectingyourmortgage.html': 'protect-mortgage-investment.html',
    'receive_mortgage_purchase_offer.html': 'mortgage-note-offer.html',
    'receive_top_mortgage_dollar.html': 'receive-top-dollar.html',
    'receive.htm': 'mortgage-note-offer.html',
    'receivetopdollar.htm': 'receive-top-dollar.html',
    'sell-alaska-mortgage-buyer.html': 'mortgage-note-offer.html',
    'sell-california-deed-of-trust-buyer.html': 'mortgage-note-offer.html',
    'sell-arizona-trust-deed-buyer.html': 'mortgage-note-offer.html',
    'sell-commercial-mortgage-buyer.html': 'mortgage-note-offer.html',
    'sell-contract-for-deed-buyer.html': 'mortgage-note-offer.html',
    'sell-commercial-note-buyer.html': 'mortgage-note-offer.html',
    'sell-florida-mortgage-buyer.html': 'mortgage-note-offer.html',
    'sell-land-contract-buyer.html': 'mortgage-note-offer.html',
    'sell-deed-of-trust-buyer.html': 'mortgage-note-offer.html',
    'sell-maryland-mortgage-buyer.html': 'mortgage-note-offer.html',
    'sell-hawaii-mortgage-buyer.html': 'mortgage-note-offer.html',
    'sell-mortgage-deed-buyer.html': 'mortgage-note-offer.html',
    'sell-nevada-trust-deed-buyer.html': 'mortgage-note-offer.html',
    'sell-new-mexico-contract-for-deed-buyer.html': 'mortgage-note-offer.html',
    'sell-mortgage-note-buyer.html': 'mortgage-note-offer.html',
    'sell-new-jersey-mortgage-buyer.html': 'mortgage-note-offer.html',
    'sell-new-york-mortgage-buyer.html': 'mortgage-note-offer.html',
    'sell-north-carolina-deed-of-trust-buyer.html': 'mortgage-note-offer.html',
    'sell-private-mortgage-buyer.html': 'mortgage-note-offer.html',
    'sell-oregon-trust-deed-buyer.html': 'mortgage-note-offer.html',
    'sell-pennsylvania-mortgage-buyer.html': 'mortgage-note-offer.html',
    'sell-private-note-buyer.html': 'mortgage-note-offer.html',
    'sell-real-estate-contract-buyer.html': 'mortgage-note-offer.html',
    'sell-south-carolina-mortgage-buyer.html': 'mortgage-note-offer.html',
    'sell-promissory-note-buyer.html': 'mortgage-note-offer.html',
    'sell-real-estate-note-buyer.html': 'mortgage-note-offer.html',
    'sell-texas-deed-of-trust-buyer.html': 'mortgage-note-offer.html',
    'sell-trust-deed-buyer.html': 'mortgage-note-offer.html',
    'sell-wisconsin-land-contract-buyer.html': 'mortgage-note-offer.html',
    'sell-virginia-deed-of-trust-buyer.html': 'mortgage-note-offer.html',
    'sell-washington-trust-deed-buyer.html': 'mortgage-note-offer.html',
    'selling/ficompar.html': 'mortgage-note-sale-steps.html',
    'selling/basic_truths.html': 'mortgage-note-sale-steps.html',
    'selling/receiveoffer.html': 'mortgage-note-offer.html',
    'selling/selling.html': 'mortgage-note-sale-steps.html',
    'sell-michigan-land-contract-buyer.html': 'mortgage-note-offer.html',
    'tmb_index.html': '',
    'index.php': '',
    'about-the-mortgage-buyer.php': 'about-the-mortgage-buyer.html',
    'create-a-mortgage-note.php': 'create-a-mortgage-note.html',
    'mortgage-buyer-testimonials.php': 'mortgage-buyer-testimonials.html',
    'mortgage-note-market-value.php': 'mortgage-note-market-value.html',
    'mortgage-note-sale-steps.php': 'mortgage-note-sale-steps.html',
    'mortgage-sale-guarantee.php': 'mortgage-sale-guarantee.html',
    'note-sale-benefits.php': 'note-sale-benefits.html',
    'note-sale-options.php': 'note-sale-options.html',
    'owner-mortgage-financing.php': 'owner-mortgage-financing.html',
    'protect-mortgage-investment.php': 'protect-mortgage-investment.html',
    'receive-top-dollar.php': 'receive-top-dollar.html',
    'best-price-policy.php': 'mortgage-sale-guarantee.html',
  });
});

for (const [from, to] of Object.entries(redirects)) {
  test(`/${from} forwards to /${to}`, async ({ page, baseURL }) => {
    await page.goto(`/${from}`);
    await expect(page).toHaveURL(`${baseURL}/${to}`);
    await expect(page.locator('h1')).toBeVisible();
  });
}

// Every old .php address, one per page, is a hidden stub pointing at its .html page.
for (const [from, to] of Object.entries(redirects).filter(([from]) => /^[a-z-]+\.php$/.test(from))) {
  test(`/${from} is a hidden stub that points to /${to}`, async ({ request }) => {
    const response = await request.get(`/${from}/`, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    const stub = await response.text();
    expect(stub.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(stub).toContain(`<link rel="canonical" href="${data.ORIGIN}${to}">`);
    expect(stub).toContain(`<meta http-equiv="refresh" content="0; url=/${to}">`);
    expect(stub).toContain('<meta name="robots" content="noindex">');
    expect(stub).toContain(`<a href="/${to}">`);
    expect((await (await request.get('/sitemap.xml')).text())).not.toContain(from);
  });
}

test('every page has a matching .php stub', () => {
  for (const page of [...data.PAGES.filter((p) => !data.NOINDEX_PAGES.includes(p)), data.REDIRECT_STUB_PAGE]) {
    const php = page.replace(/\.html$/, '.php');
    expect(redirects, php).toHaveProperty([php]);
  }
});

for (const gone of [
  'mortgageL02.html',
  'archived/sell-alaska-mortgage-buyer.html',
  'README.md',
  'package.json',
  'tests/site-data.js',
]) {
  test(`/${gone} is not published`, async ({ request }) => {
    expect((await request.get(`/${gone}`)).status()).toBe(404);
  });
}

test('the Google verification file is published unchanged and left out of the sitemap', async ({ request }) => {
  const response = await request.get(`/${data.GOOGLE_VERIFICATION_FILE}`, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect((await response.text()).trim()).toBe(`google-site-verification: ${data.GOOGLE_VERIFICATION_FILE}`);
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain(data.GOOGLE_VERIFICATION_FILE);
});

test('the published folder keeps the custom domain file', () => {
  expect(fs.readFileSync(path.join(SITE, 'CNAME'), 'utf8').trim()).toBe('themortgagebuyer.com');
});
