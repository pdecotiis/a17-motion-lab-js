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

  test('homepage v19: the scene draws, and the picture changes as the page scrolls while the stage holds', async ({ page }) => {
    await page.goto('/?view=page&page=homepage&pv=v19');
    const viewport = page.locator('.lab-page-viewport').first();
    await expect(viewport).not.toHaveCSS('overflow-y', 'hidden');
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

  test('homepage v19: the section cards build up, Machine Learning, then Trading beside it, then Technology, as the camera moves through the thirds', async ({ page }) => {
    await page.goto('/?view=page&page=homepage&pv=v19');
    const viewport = page.locator('.lab-page-viewport').first();
    await expect(viewport).not.toHaveCSS('overflow-y', 'hidden');
    // the card that is showing: the one fully in
    const showing = () => page.locator('.homepage-curve__section').evaluateAll(els => els.filter(el => getComputedStyle(el).opacity === '1').map(el => el.textContent?.trim()));
    await expect.poll(showing).toEqual(['Machine Learning']);
    const scene = await page.evaluate(() => { const root = document.querySelector('.homepage-curve') as HTMLElement; return parseFloat(getComputedStyle(root).getPropertyValue('--curve-gallery-distance')) * (root.getBoundingClientRect().width / root.offsetWidth); });
    await viewport.evaluate((el, d) => { el.scrollTop = d * 0.5; }, scene);
    await expect.poll(showing, { timeout: 8000 }).toEqual(['Machine Learning', 'Trading']);
    await viewport.evaluate((el, d) => { el.scrollTop = d * 0.9; }, scene);
    await expect.poll(showing, { timeout: 8000 }).toEqual(['Machine Learning', 'Trading', 'Technology']);
    // in a row, 8px apart
    const lefts = await page.locator('.homepage-curve__section').evaluateAll(els => els.map(el => el.getBoundingClientRect()).map((r, i, all) => (i ? Math.round(r.left - all[i - 1]!.right) : 0)));
    expect(lefts.slice(1).every(gap => gap > 0)).toBe(true);
    // and back at the start, the later two go
    await viewport.evaluate(el => { el.scrollTop = 0; });
    await expect.poll(showing, { timeout: 8000 }).toEqual(['Machine Learning']);
  });

  test('homepage v19: the section card that is showing hovers and presses with the card preset', async ({ page }) => {
    await page.goto('/?view=page&page=homepage&pv=v19');
    const viewport = page.locator('.lab-page-viewport').first();
    await expect(viewport).not.toHaveCSS('overflow-y', 'hidden');
    const card = page.locator('.homepage-curve__section[data-active]').first();
    await expect(card).toHaveText('Machine Learning');
    await expect(card).toHaveCSS('opacity', '1');
    await card.hover();
    await expect(card).toHaveAttribute('data-state', 'hovered');
    await page.mouse.down();
    await expect(card).toHaveAttribute('data-state', 'pressed');
    await page.mouse.up();
  });
});
