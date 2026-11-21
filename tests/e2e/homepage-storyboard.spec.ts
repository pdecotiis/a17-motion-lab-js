import { test, expect } from '@playwright/test';

test.describe('Homepage storyboard', () => {
  test('renders the component', async ({ page }) => {
    await page.goto('/?view=component&component=homepage-storyboard');
    await expect(page.locator('.homepage-storyboard').first()).toBeVisible();
    await expect(page.locator('.homepage-storyboard [data-motion="track"]')).toHaveCount(4);
  });

  test('v1 plays without error', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.goto('/?view=component&component=homepage-storyboard&version=v1');
    await page.waitForLoadState('networkidle');
    expect(errors).toHaveLength(0);
  });

  test('homepage v17: while the stage holds, all four columns move up until their bottoms meet the bottom of the window; the lights come on halfway', async ({ page }) => {
    await page.goto('/?view=page&page=homepage&pv=v17');
    const viewport = page.locator('.lab-page-viewport').first();
    await expect(viewport).not.toHaveCSS('overflow-y', 'hidden');   // the opening has finished and the page can scroll
    // the tracks' bottoms, in the page's own pixels (the lab may zoom the page), against the stage's top (the stage is one window tall)
    const bottoms = () => page.evaluate(() => {
      const stage = document.querySelector('.homepage-storyboard__stage') as HTMLElement;
      const zoom = stage.getBoundingClientRect().height / (stage.offsetHeight || 1);
      return [...document.querySelectorAll('.homepage-storyboard [data-motion="track"]')].map(t => Math.round((t.getBoundingClientRect().bottom - stage.getBoundingClientRect().top) / zoom));
    });
    const stageH = await page.evaluate(() => (document.querySelector('.homepage-storyboard__stage') as HTMLElement).offsetHeight);
    const lights = page.locator('.homepage-storyboard__lights');
    const before = await bottoms();
    // the scene's scroll in the window's own pixels
    const scroll = await page.evaluate(() => {
      const root = document.querySelector('.homepage-storyboard') as HTMLElement;
      return parseFloat(getComputedStyle(root).getPropertyValue('--scroll-columns-distance')) * (root.getBoundingClientRect().width / root.offsetWidth);
    });
    await viewport.evaluate((el, d) => { el.scrollTop = d * 0.4; }, scroll);
    await expect(lights).toHaveCSS('opacity', '1');   // still dark before halfway
    await viewport.evaluate((el, d) => { el.scrollTop = d; }, scroll);
    await expect.poll(async () => (await bottoms()).every((b, i) => b < before[i]! && Math.abs(b - stageH) <= 2)).toBe(true);   // all moved up, all bottoms on the bottom of the window
    await expect(lights).toHaveCSS('opacity', '0');   // light past halfway
    await viewport.evaluate(el => { el.scrollTop = 0; });
    await expect(lights).toHaveCSS('opacity', '1');   // and dark again back at the top
  });
});
