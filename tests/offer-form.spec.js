const { test, expect } = require('./fixtures');
const { FORM_ACTION, FORM_FIELDS } = require('./site-data');

const REQUIRED = {
  name: 'Test Person',
  address: '1 Test Street, Testville, NY 00000',
  telephone: '555-555-0100',
  email: 'test@example.com',
  description: 'Automated test. Not a real lead.',
};

// Captures the submission instead of letting it reach Formspree.
async function captureSubmissions(page) {
  const sent = [];
  await page.route(FORM_ACTION, (route) => {
    sent.push({ method: route.request().method(), body: new URLSearchParams(route.request().postData()) });
    return route.fulfill({ contentType: 'text/html', body: '<h1>captured</h1>' });
  });
  return sent;
}

async function fill(page, values) {
  for (const [id, value] of Object.entries(values)) await page.locator(`#${id}`).fill(value);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/mortgage-note-offer.html');
});

test('posts to the Formspree endpoint', async ({ page }) => {
  await expect(page.locator('form#feedback')).toHaveAttribute('action', FORM_ACTION);
  await expect(page.locator('form#feedback')).toHaveAttribute('method', /^post$/i);
});

test('has every field, with the expected names and required flags', async ({ page }) => {
  const fields = await page
    .locator('#feedback :is(input, select, textarea)')
    .evaluateAll((elements) => elements.map((el) => [el.id, el.name, el.required]));
  expect(fields).toEqual(FORM_FIELDS);
});

for (const missing of Object.keys(REQUIRED)) {
  test(`will not send without ${missing}`, async ({ page }) => {
    const sent = await captureSubmissions(page);
    await fill(page, { ...REQUIRED, [missing]: '' });
    await page.locator('#send').click();
    expect(await page.locator(`#${missing}`).evaluate((el) => el.validity.valueMissing)).toBe(true);
    expect(sent).toHaveLength(0);
  });
}

test('will not send an invalid email address', async ({ page }) => {
  const sent = await captureSubmissions(page);
  await fill(page, { ...REQUIRED, email: 'not-an-email' });
  await page.locator('#send').click();
  expect(await page.locator('#email').evaluate((el) => el.validity.typeMismatch)).toBe(true);
  expect(sent).toHaveLength(0);
});

test('sends what the visitor typed', async ({ page }) => {
  const sent = await captureSubmissions(page);
  await fill(page, { ...REQUIRED, balance: '50000', date_note: '2020-01-15' });
  await page.locator('#type').selectOption('Manufactured Home');
  await page.locator('#send').click();
  await expect(page.locator('h1')).toHaveText('captured');

  expect(sent).toHaveLength(1);
  expect(sent[0].method).toBe('POST');
  expect(Object.fromEntries(sent[0].body)).toMatchObject({
    Name: REQUIRED.name,
    Address: REQUIRED.address,
    Telephone: REQUIRED.telephone,
    Email: REQUIRED.email,
    'Description of Property': REQUIRED.description,
    'Type of Home': 'Manufactured Home',
    'Current Note Balance': '50000',
    'Date of Note': '2020-01-15',
  });
});
