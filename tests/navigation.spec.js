const { test, expect } = require('./fixtures');
const { NAV_LINKS } = require('./site-data');

for (const target of NAV_LINKS) {
  test(`menu takes a visitor to ${target}`, async ({ page, isMobile }) => {
    const start = target === 'index.html' ? 'about-the-mortgage-buyer.html' : 'index.html';
    await page.goto(`/${start}`);
    const menu = page.locator('nav .navbar-collapse');
    if (isMobile) {
      await expect(menu).toBeHidden();
      await page.locator('.navbar-toggle').click();
      await expect(menu).toHaveClass(/\bin\b/);
    }
    const link = menu.locator(`a[href="${target}"]`);
    if (!(await link.isVisible())) {
      await menu.locator('li.dropdown', { has: page.locator(`a[href="${target}"]`) }).locator('.dropdown-toggle').click();
    }
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/${target.replace('.', '\\.')}$`));
    await expect(page.locator('h1')).toBeVisible();
  });
}
