# themortgagebuyer

themortgagebuyer.com

## Setup (once per computer)

    npm install
    npx playwright install chromium

`npm install` also turns on a check that runs the tests before every `git push`.

## Build and test

    npm start       # preview the built site at http://127.0.0.1:8080/
    npm run build   # creates _site, the folder that gets published
    npm test        # builds, runs the tests and checks internal links

## Publishing

GitHub Actions (`.github/workflows/site.yml`) tests every push and pull
request. A push to `main` is published only if the tests pass. This needs the
repository setting **Settings > Pages > Build and deployment > Source** set to
**GitHub Actions**.

## Live site

The **Check live site** workflow runs daily and can be started from the Actions
tab. To run it from this computer: `npm run check:live`.

The site is rebuilt every January 1 to update the copyright year. GitHub turns
scheduled workflows off after 60 days without repository activity; re-enable
them on the Actions tab if that happens. The year also updates in the visitor's
browser, so the footer does not depend on the rebuild.

## Changing the site

- Every page needs `<link rel="canonical" href="https://themortgagebuyer.com/page.html">`,
  or `<meta name="robots" content="noindex">`. `sitemap.xml` is generated from
  these during the build.
- If you rename or remove a page that has an equivalent, add it to
  `redirects.json`.
- Update `tests/site-data.js` (and `tests/seo.spec.js` for redirects) in the
  same commit when you change the site on purpose.

The tests run offline, so no form submissions or ad hits are sent.
