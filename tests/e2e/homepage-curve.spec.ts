import { test, expect } from '@playwright/test';

test.describe('Homepage curve', () => {
  test('renders the component', async ({ page }) => {
    await page.goto('/?view=component&component=homepage-curve');
    await expect(page.locator('.homepage-curve').first()).toBeVisible();
    await expect(page.locator('.homepage-curve__canvas canvas')).toHaveCount(1);
  });

  test('v1 plays without error', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.goto('/?view=component&component=homepage-curve&version=v1');
    await page.waitForLoadState('networkidle');
    expect(errors).toHaveLength(0);
  });

  test('homepage v21: the scene draws, and the picture changes as the page scrolls while the stage holds', async ({ page }) => {
    await page.goto('/?view=page&page=homepage&pv=v21');
    const viewport = page.locator('.lab-page-viewport').first();
    await expect(viewport).not.toHaveCSS('overflow-y', 'hidden', { timeout: 15000 });   // (the opening: the logo, the headline, then the scene)
    const canvas = page.locator('.homepage-curve__canvas canvas');
    await page.waitForTimeout(800);
    const before = await canvas.screenshot();
    await viewport.evaluate(el => { el.scrollTop = el.clientHeight * 0.6; });
    await page.waitForTimeout(1500);
    const after = await canvas.screenshot();
    expect(after.equals(before)).toBe(false);   // the camera has moved
    const stageTop = await page.evaluate(() => Math.round(document.querySelector('.homepage-curve__stage')!.getBoundingClientRect().top - document.querySelector('.lab-page-viewport')!.getBoundingClientRect().top));
    expect(stageTop).toBe(0);   // and the stage held
  });

  test('homepage v21: the three section cards come in with the scene after the opening, in three columns across the bottom, and stay as the page scrolls', async ({ page }) => {
    await page.goto('/?view=page&page=homepage&pv=v21');
    const viewport = page.locator('.lab-page-viewport').first();
    await expect(viewport).not.toHaveCSS('overflow-y', 'hidden', { timeout: 15000 });   // (the opening: the logo, the headline, then the scene)
    const showing = () => page.locator('.homepage-curve__section').evaluateAll(els => els.filter(el => getComputedStyle(el).opacity === '1').map(el => el.textContent?.trim()));
    await expect.poll(showing, { timeout: 10000 }).toEqual(['Machine Learning', 'Trading', 'Technology']);
    // three columns, 8px apart, inside 32px margins
    const gaps = await page.locator('.homepage-curve__section').evaluateAll(els => els.map(el => el.getBoundingClientRect()).map((r, i, all) => (i ? Math.round(r.left - all[i - 1]!.right) : 0)));
    expect(gaps.slice(1)).toEqual([8, 8]);
    const scene = await page.evaluate(() => { const root = document.querySelector('.homepage-curve') as HTMLElement; return parseFloat(getComputedStyle(root).getPropertyValue('--curve-gallery-distance')) * (root.getBoundingClientRect().width / root.offsetWidth); });
    await viewport.evaluate((el, d) => { el.scrollTop = d * 0.5; }, scene);
    await page.waitForTimeout(600);
    expect(await showing()).toEqual(['Machine Learning', 'Trading', 'Technology']);
  });

  test('homepage v21: clicking a card takes the camera along the path to the start of its part, forward or back', async ({ page }) => {
    await page.goto('/?view=page&page=homepage&pv=v21');
    const viewport = page.locator('.lab-page-viewport').first();
    await expect(viewport).not.toHaveCSS('overflow-y', 'hidden', { timeout: 15000 });   // (the opening: the logo, the headline, then the scene)
    const showing = () => page.locator('.homepage-curve__section').evaluateAll(els => els.filter(el => getComputedStyle(el).opacity === '1').map(el => el.textContent?.trim()));
    const scene = await page.evaluate(() => { const root = document.querySelector('.homepage-curve') as HTMLElement; return parseFloat(getComputedStyle(root).getPropertyValue('--curve-gallery-distance')) * (root.getBoundingClientRect().width / root.offsetWidth); });
    await expect.poll(showing, { timeout: 8000 }).toEqual(['Machine Learning', 'Trading', 'Technology']);
    const at = () => viewport.evaluate((el, d) => el.scrollTop / d, scene);
    // Technology, from the start: forward to where its part begins (about two thirds of the way)
    await page.locator('.homepage-curve__section', { hasText: 'Technology' }).click();
    await expect.poll(at, { timeout: 8000 }).toBeGreaterThan(0.6);
    // Trading: back to where its part begins (about a third)
    await page.locator('.homepage-curve__section', { hasText: 'Trading' }).click();
    await expect.poll(at, { timeout: 8000 }).toBeLessThan(0.4);
    expect(await at()).toBeGreaterThan(0.3);
    // Machine Learning: back to the start
    await page.locator('.homepage-curve__section', { hasText: 'Machine Learning' }).click();
    await expect.poll(() => viewport.evaluate(el => el.scrollTop), { timeout: 8000 }).toBeLessThan(2);
  });

  test('homepage v21: the section card that is showing hovers and presses with the card preset', async ({ page }) => {
    await page.goto('/?view=page&page=homepage&pv=v21');
    const viewport = page.locator('.lab-page-viewport').first();
    await expect(viewport).not.toHaveCSS('overflow-y', 'hidden', { timeout: 15000 });   // (the opening: the logo, the headline, then the scene)
    const card = page.locator('.homepage-curve__section[data-active]').first();
    await expect(card).toHaveText('Machine Learning', { timeout: 10000 });
    await expect(card).toHaveCSS('opacity', '1');
    await card.hover();
    await expect(card).toHaveAttribute('data-state', 'hovered');
    await page.mouse.down();
    await expect(card).toHaveAttribute('data-state', 'pressed');
    await page.mouse.up();
  });
});
