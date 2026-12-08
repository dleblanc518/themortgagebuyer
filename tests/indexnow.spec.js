const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { test, expect } = require('./fixtures');
const data = require('./site-data');
const { KEY, addresses, payload } = require('../scripts/indexnow');

const ROOT = path.resolve(__dirname, '..');

test.beforeEach(({ isMobile }, testInfo) => {
  testInfo.skip(isMobile, 'Covered by the desktop run');
});

test('the IndexNow key file is published and left out of the sitemap', async ({ request }) => {
  expect(KEY).toMatch(/^[a-f0-9]{32}$/);
  const response = await request.get(`/${KEY}.txt`, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect((await response.text()).trim()).toBe(KEY);
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain(KEY);
});

test('sending every page matches the sitemap exactly', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const listed = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1]);
  expect(addresses(fs.readdirSync(ROOT)).sort()).toEqual(listed.sort());
});

test('only changed, indexable pages are sent', () => {
  expect(addresses([
    'index.html', 'note-sale-benefits.html', 'mortgage-note-offer-submission.html', '404.html',
    data.REDIRECT_STUB_PAGE, data.GOOGLE_VERIFICATION_FILE, 'deleted-page.html', 'scripts/build.js', '',
  ])).toEqual([data.ORIGIN, `${data.ORIGIN}note-sale-benefits.html`]);
});

test('the message names this site and its key file', () => {
  expect(payload([data.ORIGIN])).toEqual({
    host: 'themortgagebuyer.com',
    key: KEY,
    keyLocation: `${data.ORIGIN}${KEY}.txt`,
    urlList: [data.ORIGIN],
  });
});

test('a dry run lists the addresses without sending them', () => {
  const output = execFileSync('node', ['scripts/indexnow.js', '--all', '--dry-run'], { cwd: ROOT }).toString();
  expect(output).toContain(`${data.ORIGIN}note-sale-benefits.html`);
  expect(output).not.toContain('accepted');
});

test('the workflow notifies search engines only after publishing', () => {
  const workflow = fs.readFileSync(path.join(ROOT, '.github/workflows/site.yml'), 'utf8');
  const publish = workflow.slice(workflow.indexOf('\n  publish:'));
  expect(publish.indexOf('node scripts/indexnow.js')).toBeGreaterThan(publish.indexOf('actions/deploy-pages'));
});
