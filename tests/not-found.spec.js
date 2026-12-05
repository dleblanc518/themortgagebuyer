const { test, expect } = require('./fixtures');
const data = require('./site-data');

const MISSING = '/some/old/folder/page.htm';

test.beforeEach(async ({ page }) => {
  const response = await page.goto(MISSING);
  expect(response.status()).toBe(404);
});

test('explains the problem and gives ways to get in touch', async ({ page }) => {
  await expect(page.locator('h1')).toHaveText('Page Not Found');
  await expect(page.locator(`.content > p a[href="${data.PHONE_LINK}"]`)).toHaveText(data.PHONE_TEXT);
  await expect(page.locator(`.content > p a[href="mailto:${data.EMAIL}"]`)).toBeVisible();
  await expect(page.locator('footer .business-address')).toHaveText(data.ADDRESS);
  await expect(page.locator('footer .copyright-year')).toHaveText(String(new Date().getFullYear()));
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('has styles, scripts and the full menu at any folder depth', async ({ page, request }) => {
  const state = await page.evaluate(() => ({
    sheets: [...document.styleSheets].map((sheet) => sheet.cssRules.length > 0),
    jquery: !!window.jQuery,
  }));
  expect(state).toEqual({ sheets: [true, true], jquery: true });
  const links = await page
    .locator('nav .navbar-nav a:not(.dropdown-toggle)')
    .evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href')));
  expect(links).toEqual(data.NAV_LINKS.map((href) => (href === '/' ? '/' : `/${href}`)));
  for (const href of links) expect((await request.get(href)).status()).toBe(200);
});

test('takes a visitor to the offer form', async ({ page }) => {
  await page.locator('.content > p a[href="/mortgage-note-offer.html"]').click();
  await expect(page.locator('form#feedback')).toBeVisible();
});

test('fits the screen without sideways scrolling', async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
