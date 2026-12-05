// Every test runs offline: nothing reaches Formspree, Google Ads or any other
// outside server. jQuery (tests/vendor) and Bootstrap (node_modules) are served locally,
// at the same versions the pages request.
const base = require('@playwright/test');

const LIBRARIES = {
  'https://code.jquery.com/jquery-1.11.3.min.js': require.resolve('./vendor/jquery-1.11.3.min.js'),
  'https://maxcdn.bootstrapcdn.com/bootstrap/3.3.4/js/bootstrap.min.js':
    require.resolve('bootstrap/dist/js/bootstrap.min.js'),
};

const test = base.test.extend({
  context: async ({ context }, use) => {
    await context.route(
      (url) => url.hostname !== '127.0.0.1',
      (route) => {
        const file = LIBRARIES[route.request().url()];
        if (!file) return route.fulfill({ status: 204, body: '' });
        return route.fulfill({
          path: file,
          contentType: 'text/javascript',
          headers: { 'Access-Control-Allow-Origin': '*' },
        });
      },
    );
    await use(context);
  },
});

module.exports = { test, expect: base.expect };
