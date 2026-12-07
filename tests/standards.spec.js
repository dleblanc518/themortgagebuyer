// Page standards: titles, descriptions, menu, footer and structured data.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('./fixtures');
const { SITE } = require('./files');
const data = require('./site-data');

const ALL = [...data.PAGES, '404.html'];

// Every published .html file that is a web page (the Google verification file is not).
function publishedPages(dir = SITE) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return publishedPages(full);
    return /\.html?$/.test(entry.name) && entry.name !== data.GOOGLE_VERIFICATION_FILE ? [full] : [];
  });
}
const html = (file) => fs.readFileSync(path.join(SITE, file), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const first = (file, pattern) => (html(file).match(pattern) || [])[1] || '';
const fromRoot = (href) => (href === '/' ? '/' : href.replace(/^\//, ''));

test.describe('every page', () => {
  test.beforeEach(({ isMobile }, testInfo) => testInfo.skip(isMobile, 'Covered by the desktop run'));

  test('has its own title under 60 characters', () => {
    const titles = ALL.map((file) => first(file, /<title>([\s\S]*?)<\/title>/));
    for (const [i, title] of titles.entries()) {
      expect(title.length, ALL[i]).toBeGreaterThan(0);
      expect(title.length, ALL[i]).toBeLessThan(60);
    }
    expect(new Set(titles).size).toBe(ALL.length);
  });

  test('has its own description of 140 to 160 characters', () => {
    const descriptions = ALL.map((file) => first(file, /<meta name="description" content="([^"]*)"/));
    for (const [i, description] of descriptions.entries()) {
      expect(description.length, ALL[i]).toBeGreaterThanOrEqual(140);
      expect(description.length, ALL[i]).toBeLessThanOrEqual(160);
    }
    expect(new Set(descriptions).size).toBe(ALL.length);
  });

  test('has no keywords tag and links home as "/"', () => {
    for (const file of ALL) {
      expect(html(file), file).not.toMatch(/name="keywords"/i);
      expect(html(file), file).not.toMatch(/href="\/?index\.html/);
    }
  });

  test('carries the same footer', () => {
    const footers = ALL.map((file) =>
      first(file, /(<footer[\s\S]*?<\/footer>)/).replace(/href="\/(?=[a-z])/g, 'href="').replace(/\r/g, ''),
    );
    for (const [i, footer] of footers.entries()) expect(footer, ALL[i]).toBe(footers[0]);
  });
});

for (const file of ALL) {
  test(`${file}: footer has the business details and every main page`, async ({ page }) => {
    await page.goto(`/${file}`);
    const footer = page.locator('footer');
    await expect(footer).toContainText('The Mortgage Buyer');
    await expect(footer).toContainText(data.ADDRESS);
    await expect(footer).toContainText(data.VERSE);
    await expect(footer.locator(`a[href="${data.PHONE_LINK}"]`)).toHaveText(data.PHONE_TEXT);
    await expect(footer.locator(`a[href="mailto:${data.EMAIL}"]`)).toHaveText(data.EMAIL);
    // BBB does not allow businesses that are not accredited to use its seal.
    await expect(page.locator('img[src*="bbb.org"], a[href*="bbb.org"]')).toHaveCount(0);
    const links = await footer.locator('ul a').evaluateAll((a) => a.map((el) => el.getAttribute('href')));
    expect(links.map(fromRoot)).toEqual(data.FOOTER_LINKS);
  });

  test(`${file}: only "top of page" links point to "#"`, async ({ page }) => {
    await page.goto(`/${file}`);
    const texts = await page.locator('a[href="#"]').allTextContents();
    for (const text of texts) expect(text).toMatch(/top/i);
  });
}

test('top menu items have real addresses and still open their submenu', async ({ page, isMobile }) => {
  await page.goto('/index.html');
  const toggles = page.locator('nav .dropdown-toggle');
  expect(await toggles.evaluateAll((a) => a.map((el) => el.getAttribute('href')))).toEqual(data.MENU_HEADINGS);
  if (isMobile) await page.locator('.navbar-toggle').click();
  for (let i = 0; i < data.MENU_HEADINGS.length; i++) {
    await toggles.nth(i).click();
    await expect(page.locator('nav li.dropdown').nth(i).locator('.dropdown-menu')).toBeVisible();
    await expect(page).toHaveURL(/index\.html$/);
  }
});

test('the home page describes the business to search engines', async ({ page }) => {
  await page.goto('/');
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(blocks).toHaveLength(1);
  expect(JSON.parse(blocks[0])).toEqual(data.STRUCTURED_DATA);
});

test('the removed duplicate page forwards to the guarantee page', async ({ page, baseURL }) => {
  await page.goto('/best-price-policy.html');
  await expect(page).toHaveURL(`${baseURL}/mortgage-sale-guarantee.html`);
});

test.describe('page basics', () => {
  test.beforeEach(({ isMobile }, testInfo) => testInfo.skip(isMobile, 'Covered by the desktop run'));

  test('every published page starts with the doctype and nothing before it', () => {
    const pages = publishedPages();
    expect(pages.length).toBeGreaterThan(80);
    for (const file of pages) {
      expect(fs.readFileSync(file, 'utf8').startsWith('<!DOCTYPE html>'), path.relative(SITE, file)).toBe(true);
    }
  });

  test('no page carries the old, commented-out Google Tag Manager code', () => {
    for (const file of publishedPages()) {
      expect(fs.readFileSync(file, 'utf8'), path.relative(SITE, file)).not.toMatch(/GTM-PMZ7BSX|Google Tag Manager/);
    }
  });

  test('every page has exactly one title and one description', () => {
    for (const file of ALL) {
      const source = html(file);
      expect(source.match(/<title>/g) || [], file).toHaveLength(1);
      expect(source.match(/<meta name="description"/g) || [], file).toHaveLength(1);
    }
  });

  test('indexable pages have exactly one canonical tag; the others have none', () => {
    for (const file of ALL) {
      const expected = data.NOINDEX_PAGES.includes(file) || file === '404.html' ? 0 : 1;
      expect((html(file).match(/rel="canonical"/g) || []).length, file).toBe(expected);
    }
  });

  test('the old best price address is a hidden stub that points to the guarantee page', () => {
    const stub = html(data.REDIRECT_STUB_PAGE);
    expect(stub).toContain('<link rel="canonical" href="https://themortgagebuyer.com/mortgage-sale-guarantee.html">');
    expect(stub).toContain('<meta http-equiv="refresh" content="0; url=/mortgage-sale-guarantee.html">');
    expect(stub).toContain('<meta name="robots" content="noindex">');
    expect(stub).toMatch(/<a href="\/mortgage-sale-guarantee\.html">[^<]+<\/a>/);
  });

  test('the market value page explains rates without dating itself', () => {
    const text = html('mortgage-note-market-value.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(text).not.toMatch(/historical lows|never been higher|current level of interest rates/i);
    expect(text).toContain('moves inversely to market interest rates');
    expect(text).toMatch(/When rates rise, the value of fixed-rate notes falls, and when rates fall, their value rises/);
  });
});
