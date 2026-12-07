const fs = require('fs');
const path = require('path');
const { test, expect } = require('./fixtures');
const { ROOT, SITE, existsExactCase } = require('./files');
const data = require('./site-data');

test('the set of live pages is unchanged', () => {
  const found = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html')).sort();
  expect(found).toEqual([...data.PAGES, '404.html', data.GOOGLE_VERIFICATION_FILE, data.REDIRECT_STUB_PAGE].sort());
});

test('icon fonts load', async ({ page }) => {
  await page.goto('/note-sale-options.html');
  const loaded = await page.evaluate(async () => (await document.fonts.load('14px "Glyphicons Halflings"')).length);
  expect(loaded).toBeGreaterThan(0);
});

test('style sheets only reference files that exist', () => {
  const css = ['custom.css', 'bootstrap.min.css']
    .map((name) => fs.readFileSync(path.join(SITE, 'css', name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
    .join('\n');
  const missing = [...css.matchAll(/url\(\s*['"]?([^'")]+)/g)]
    .map((m) => m[1])
    .filter((ref) => !/^(data:|https?:|\/\/)/.test(ref))
    .filter((ref) => !existsExactCase(path.posix.join('css', ref.split(/[?#]/)[0])));
  expect(missing).toEqual([]);
});

for (const file of data.PAGES) {
  test.describe(file, () => {
    let errors;

    test.beforeEach(async ({ page }) => {
      errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const response = await page.goto(`/${file}`);
      expect(response.status()).toBe(200);
    });

    test('has a title, description, viewport and one main heading', async ({ page }) => {
      expect((await page.title()).trim()).not.toBe('');
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
      await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /width=device-width/);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toBeVisible();
    });

    test('loads scripts and styles without errors', async ({ page }) => {
      const state = await page.evaluate(() => ({
        jquery: window.jQuery && window.jQuery.fn.jquery,
        bootstrap: !!(window.jQuery && window.jQuery.fn.collapse && window.jQuery.fn.dropdown),
        sheets: [...document.querySelectorAll('link[rel="stylesheet"]')]
          .filter((link) => link.getAttribute('href').startsWith('css/'))
          .map((link) => !!link.sheet && link.sheet.cssRules.length > 0),
      }));
      expect(state.jquery).toBe('1.11.3');
      expect(state.bootstrap).toBe(true);
      expect(state.sheets).toEqual([true, true]);
      expect(errors).toEqual([]);
    });

    test('shows every local image', async ({ page }) => {
      const broken = await page.evaluate(async () => {
        const local = [...document.images].filter((img) => img.src.startsWith(location.origin));
        await Promise.all(local.map((img) => img.decode().catch(() => {})));
        return local.filter((img) => !img.naturalWidth).map((img) => img.getAttribute('src'));
      });
      expect(broken).toEqual([]);
    });

    test('has no broken links or missing files', async ({ page }) => {
      const refs = await page.evaluate(() =>
        [...document.querySelectorAll('a[href], link[href], script[src], img[src], form[action]')].map((el) => {
          const raw = (el.getAttribute('href') ?? el.getAttribute('src') ?? el.getAttribute('action')).trim();
          const url = new URL(raw, document.baseURI);
          return {
            raw,
            // Full links back to our own domain count as local too.
            local: url.origin === location.origin || /^(www\.)?themortgagebuyer\.com$/.test(url.hostname),
            path: decodeURIComponent(url.pathname).slice(1),
            hash: url.hash.slice(1),
            samePage: url.pathname === location.pathname,
            targetExists: !url.hash || !!document.getElementById(url.hash.slice(1)),
          };
        }),
      );
      const broken = refs
        .filter((r) => r.local)
        .filter((r) => !existsExactCase(r.path || 'index.html') || (r.samePage && !r.targetExists))
        .map((r) => r.raw);
      expect(broken).toEqual([]);
    });

    test('has the full navigation menu and a footer', async ({ page }) => {
      const links = await page
        .locator('nav .navbar-nav a:not(.dropdown-toggle)')
        .evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href')));
      expect(links).toEqual(data.NAV_LINKS);
      await expect(page.locator('footer')).toBeVisible();
    });

    test('uses the correct phone number and email address', async ({ page }) => {
      const hrefs = (selector) =>
        page.locator(selector).evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href').trim()));
      for (const href of await hrefs('a[href^="tel:"]')) expect(href).toBe(data.PHONE_LINK);

      const text = await page.locator('body').innerText();
      const found = [
        ...(text.match(/\(?\b\d{3}\)?[\s.-]*\d{3}[\s.-]\d{4}\b/g) || []),
        ...(text.match(/[\w.+-]+@[\w-]+\.\w+/g) || []),
        ...(await hrefs('a[href^="mailto:"]')).map((href) => href.slice('mailto:'.length)),
      ];
      const others = found.filter((value) => value !== data.PHONE_TEXT && value !== data.EMAIL);
      expect(others).toEqual([]);
    });

    test('shows the right address on every email link', async ({ page }) => {
      const links = await page
        .locator('a[href^="mailto:"]')
        .evaluateAll((anchors) => anchors.map((a) => [a.getAttribute('href'), a.textContent.trim()]));
      for (const [href, text] of links) {
        expect(href).toBe(`mailto:${data.EMAIL}`);
        if (text.includes('@')) expect(text).toBe(data.EMAIL);
      }
    });

    test('has the correct canonical or noindex tag', async ({ page }) => {
      const canonical = page.locator('link[rel="canonical"]');
      const noindex = page.locator('meta[name="robots"][content*="noindex"]');
      if (data.NOINDEX_PAGES.includes(file)) {
        await expect(noindex).toHaveCount(1);
        await expect(canonical).toHaveCount(0);
        return;
      }
      await expect(noindex).toHaveCount(0);
      const target = data.CANONICAL_ELSEWHERE[file] ?? (file === 'index.html' ? '' : file);
      await expect(canonical).toHaveCount(1);
      await expect(canonical).toHaveAttribute('href', data.ORIGIN + target);
    });

    test('has no copied one-off tracking requests', async ({ page }) => {
      await expect(page.locator('script[src*="doubleclick.net"]')).toHaveCount(0);
    });

    test('shows the business address once, and no old location', async ({ page }) => {
      const text = await page.locator('body').innerText();
      expect(text.split(data.ADDRESS)).toHaveLength(2);
      await expect(page.locator('footer .business-address')).toHaveText(data.ADDRESS);
      expect(text).not.toMatch(data.OLD_LOCATIONS);
    });

    test('shows the current copyright year', async ({ page }) => {
      const year = new Date().getFullYear();
      // As published, before any script runs.
      const html = await (await page.request.get(`/${file}`)).text();
      expect(html).toContain(`<span class="copyright-year">${year}</span>`);
      // And in the browser after a new year, without a rebuild.
      await page.clock.setFixedTime(new Date(`${year + 3}-06-15T12:00:00`));
      await page.reload();
      await expect(page.locator('footer .copyright-year')).toHaveText(String(year + 3));
    });

    test('fits the screen without sideways scrolling', async ({ page }) => {
      await page.waitForLoadState('load');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('has exactly one Google tag block, right after <head>', async ({ page }) => {
      const raw = await (await page.request.get(`/${file}`)).text();
      const tagUrl = `https://www.googletagmanager.com/gtag/js?id=${data.GOOGLE_TAG_ID}`;
      expect(raw.split('<!-- Google tag (gtag.js) -->')).toHaveLength(2);
      expect(raw).toMatch(/<head>\s*<!-- Google tag \(gtag\.js\) -->\s*<script async src="https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-7NEJ5CEYJB"><\/script>\s*<script>[^]*?gtag\('js', new Date\(\)\);[^]*?<\/script>/);
      const source = raw.replace(/<!--[\s\S]*?-->/g, '');
      expect(source.split(tagUrl)).toHaveLength(2);
      expect(source.match(/googletagmanager\.com/g) || []).toHaveLength(1);
      expect(source.match(/gtag\('config'/g) || []).toHaveLength(1);
      expect(source).toContain(`gtag('config', '${data.GOOGLE_TAG_ID}');`);
      expect(source).not.toMatch(/G-X{6,}/);
      expect(source).not.toMatch(/gtm\.js|AW-1072501439|GTM-PMZ7BSX|GTM-WVMLJ7MZ/);
      await expect(page.locator(`script[src="${tagUrl}"]`)).toHaveCount(1);
      expect(await page.evaluate(() => (window.dataLayer || []).filter((entry) => entry[0] === 'js').length)).toBe(1);
    });
  });
}
