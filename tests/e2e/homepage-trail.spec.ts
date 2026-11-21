import { test, expect } from '@playwright/test';

// a pointer sweep at a steady pace (a step about every frame), so a busy machine running many tests at once does not skip the trail's tiles
const glide = async (page: import('@playwright/test').Page, x0: number, y0: number, x1: number, y1: number, steps: number) => {
  await page.mouse.move(x0, y0);
  for (let i = 1; i <= steps; i++) { await page.mouse.move(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps); await page.waitForTimeout(16); }
};

// the homepage with the trail's version v in its slot (an unsaved motion map, as the Motion Map panel makes)
const withVersion = (v: string) => {
  const map = { menu: 'none', 'page-intro-pattern': 'none', header: 'none', 'page-header-title': `homepage-trail@${v}`, 'grid-container-mosaic-routing': 'none', 'card-feature': 'none', 'prompts-footer-section': 'none', footer: 'none' };
  return `/?view=page&page=homepage&pv=v18&preview=1&mm=${encodeURIComponent(Buffer.from(JSON.stringify(map)).toString('base64'))}`;
};

test.describe('Homepage trail', () => {
  // these follow a pointer sweep in real time, so they run one after another (several at once starve each other of frames and the trail skips tiles)
  test.describe.configure({ mode: 'default' });
  test('renders the component', async ({ page }) => {
    await page.goto('/?view=component&component=homepage-trail');
    await expect(page.locator('.homepage-trail').first()).toBeVisible();
    await expect(page.locator('.homepage-trail [data-motion="tile"]')).toHaveCount(16);
    await expect(page.locator('.homepage-trail [data-motion="feature"]')).toHaveText(['Machine Learning', 'Trading', 'Technology']);
    await expect(page.locator('.homepage-trail__logo')).toBeVisible();
    await expect(page.locator('.homepage-trail__headline')).toHaveText('We believe deep learning is the future of quantitative trading.');
  });

  test('v1 plays without error', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.goto('/?view=component&component=homepage-trail&version=v1');
    await page.waitForLoadState('networkidle');
    expect(errors).toHaveLength(0);
  });

  test('moving the pointer across it shows tiles along the path, which then fade', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto(withVersion('v1'));   // the page fills the window: room for a long pass
    const root = page.locator('.homepage-trail').first();
    await expect(root).toBeVisible();
    await expect(page.locator('.homepage-trail[data-trail-motion]')).toHaveCount(1, { timeout: 15000 });   // the trail is listening
    const box = (await root.boundingBox())!;
    const y = box.y + Math.min(box.height, 600) / 2;
    const moving = glide(page, 60, y, 1540, y, 90);   // 1480px of travel: a tile every 80px (checked while it moves)
    const showing = () => page.locator('.homepage-trail [data-motion="tile"]').evaluateAll(els => els.filter(el => parseFloat(getComputedStyle(el).opacity) > 0.01).length);
    await expect.poll(showing, { intervals: [50] }).toBeGreaterThanOrEqual(3);   // tiles along the way ...
    await moving;
    // ... and all of them have gone once the pointer stops
    await expect.poll(showing, { timeout: 3000 }).toBe(0);
  });

  test('every 10th tile is a section card, in turn: the first long pass brings out Machine Learning, held longer than the pictures', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto(withVersion('v1'));
    const root = page.locator('.homepage-trail').first();
    await expect(root).toBeVisible();
    await expect(page.locator('.homepage-trail[data-trail-motion]')).toHaveCount(1, { timeout: 15000 });   // the trail is listening
    const box = (await root.boundingBox())!;
    const y = box.y + Math.min(box.height, 600) / 2;
    const moving = glide(page, 60, y, 1540, y, 90);   // about 18 tiles: the 10th is the first section card (checked while it moves)
    const opacity = (label: string) => page.locator('.homepage-trail [data-motion="feature"]', { hasText: label }).evaluate(el => parseFloat(getComputedStyle(el).opacity));
    await expect.poll(() => opacity('Machine Learning'), { intervals: [50] }).toBeGreaterThan(0.5);
    await moving;
    expect(await opacity('Trading')).toBe(0);
    // the pictures have all gone while the card is still there
    const tilesShowing = () => page.locator('.homepage-trail [data-motion="tile"]').evaluateAll(els => els.filter(el => parseFloat(getComputedStyle(el).opacity) > 0.01).length);
    await expect.poll(tilesShowing, { timeout: 3000 }).toBe(0);
    await expect.poll(() => opacity('Machine Learning'), { timeout: 3000 }).toBe(0);
  });

  const sweep = async (page: import('@playwright/test').Page, y: number) => {
    await glide(page, 80, y, 1000, y + 60, 55);   // about 12 tiles: the 10th is a section card
  };
  const opacityOf = (page: import('@playwright/test').Page, selector: string) => page.locator(selector).evaluate(el => parseFloat(getComputedStyle(el).opacity));

  for (const v of ['v2', 'v3']) {
    test(`${v}: the section card that comes out becomes a small bento, then goes`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(withVersion(v));
      await expect(page.locator('.homepage-trail').first()).toBeVisible();
      await expect(page.locator('.homepage-trail[data-trail-motion]')).toHaveCount(1, { timeout: 15000 });   // the trail is listening
      await sweep(page, 300);
      const card = page.locator('[data-motion="feature"]', { hasText: 'Machine Learning' });
      // the card shortens to the top of its column (196px of 267) while the cells beside and under it open
      await expect.poll(() => card.evaluate(el => Math.round(el.getBoundingClientRect().height)), { timeout: 3000 }).toBeLessThan(205);
      if (v === 'v2') {
        expect(await opacityOf(page, '[data-motion="feature-picture"] >> nth=0')).toBeGreaterThan(0.5);
        expect(await opacityOf(page, '[data-motion="feature-pattern"] >> nth=0')).toBeGreaterThan(0.5);
      }
      await expect.poll(() => card.evaluate(el => parseFloat(getComputedStyle(el).opacity)), { timeout: 5000 }).toBe(0);
    });
  }

  test('v4: each section card docks into the bento along the bottom, a column each; with all three the trail stops', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(withVersion('v4'));
    await expect(page.locator('.homepage-trail').first()).toBeVisible();
    await expect(page.locator('.homepage-trail[data-trail-motion]')).toHaveCount(1, { timeout: 15000 });   // the trail is listening
    for (const y of [300, 360, 420]) { await sweep(page, y); await page.waitForTimeout(1800); }
    const cards = page.locator('[data-motion="feature"]');
    const boxes = await cards.evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width)]; }));
    // three columns of one width, 8px apart, 24px in from the edges, their tops in line
    expect(boxes[0]![0]).toBe(24);
    expect(boxes[1]![0]! - (boxes[0]![0]! + boxes[0]![2]!)).toBeLessThanOrEqual(9);
    expect(new Set(boxes.map(b => b[1])).size).toBe(1);
    await sweep(page, 200);
    await page.waitForTimeout(300);
    const tilesShowing = await page.locator('[data-motion="tile"]').evaluateAll(els => els.filter(el => parseFloat(getComputedStyle(el).opacity) > 0.01).length);
    expect(tilesShowing).toBe(0);
  });

  test('v5: the tiles jump; one sweep brings the six pieces of the v15 bento, each jumping down into its cell under the headline', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(withVersion('v5'));
    await expect(page.locator('.homepage-trail').first()).toBeVisible();
    await expect(page.locator('.homepage-trail[data-trail-motion]')).toHaveCount(1, { timeout: 15000 });   // the trail is listening
    await glide(page, 60, 300, 1380, 330, 80);   // one sweep across the window, about 16 tiles: every 2nd is a piece of the bento
    await page.waitForTimeout(1800);
    const rect = (sel: string) => page.locator(sel).evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }));
    const cards = await rect('[data-motion="feature"]'), pics = await rect('[data-motion="bento-picture"]');
    const headline = (await rect('.homepage-trail__headline'))[0]!;
    // three columns of one width, 8px apart, under the headline; Trading's card at the bottom of its column, under its picture
    const [c0, c1, c2] = cards as [number[], number[], number[]], [p0, p1, p2] = pics as [number[], number[], number[]];
    expect(c0[2]).toBe(c1[2]); expect(c1[2]).toBe(c2[2]);
    expect(Math.abs(c1[0]! - (c0[0]! + c0[2]! + 8))).toBeLessThanOrEqual(1);
    expect(c0[1]!).toBeGreaterThan(headline[1]! + headline[3]!);
    expect(p0[0]).toBe(c0[0]); expect(Math.abs(p0[1]! - (c0[1]! + c0[3]! + 8))).toBeLessThanOrEqual(1);
    expect(p1[0]).toBe(c1[0]); expect(Math.abs(c1[1]! - (p1[1]! + p1[3]! + 8))).toBeLessThanOrEqual(1);
    expect(p2[0]).toBe(c2[0]); expect(p1[1]).toBe(c0[1]);
    expect(await page.locator('[data-motion="feature"][data-docked]').count()).toBe(3);
    expect(await opacityOf(page, '.homepage-trail__headline')).toBe(1);
  });

  test('v6: the trail is v1\'s (grow in, shrink and fade), pictures only, in portrait, landscape and square shapes', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(withVersion('v6'));
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    await page.waitForTimeout(3900);   // the opening plays first: no trail until it has
    const moving = glide(page, 100, 300, 1300, 340, 70);
    const shapes = () => page.locator('[data-motion="tile"]').evaluateAll(els => [...new Set(els.filter(el => el.style.width).map(el => (parseFloat(el.style.width) / parseFloat(el.style.height)).toFixed(2)))]);
    await expect.poll(async () => (await shapes()).length, { intervals: [50] }).toBe(3);   // 0.75 (portrait), 1.34 (landscape), 1.00 (square)
    await moving;
    expect(await opacityOf(page, '[data-motion="feature"] >> nth=0')).toBe(0);   // no section cards in the trail
    await expect.poll(() => page.locator('[data-motion="tile"]').evaluateAll(els => els.filter(el => parseFloat(getComputedStyle(el).opacity) > 0.01).length), { timeout: 3000 }).toBe(0);   // and they fade away
  });

  test('v6: scrolling builds Machine Learning\'s slide, then Trading\'s and Technology\'s, as the storyboard has them, and the trail stops', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(withVersion('v6'));
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    const slab = (name: string) => page.locator(`[data-slab="${name}"]`).evaluate(el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
    const scrollTo = (y: number) => page.locator('.homepage-trail').evaluate((root, y) => { let el = root.parentElement; while (el && !['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) el = el.parentElement; el!.scrollTop = y; }, y);
    await page.waitForTimeout(3900);   // the opening plays (the logo, then the headline and the cards), and the page's scroll lock lets go once it has
    // the first frame: the three cards peek along the bottom
    expect(await slab('ml')).toEqual([32, 752, 453, 303]);
    expect(await slab('trading')).toEqual([493, 752, 453, 303]);
    expect(await slab('tech')).toEqual([955, 752, 453, 303]);
    await scrollTo(526);   // the third frame: risen, the pattern opened between Machine Learning and Trading, Machine Learning widening from the start
    await expect.poll(() => slab('pattern')).toEqual([611, 226, 495, 642]);
    expect(await opacityOf(page, '[data-slab="trading"] .homepage-trail__slab-small')).toBe(0);   // the cards' text goes while they move
    expect((await slab('tech'))[2]).toBe(143);
    expect((await slab('ml'))[2]).toBe(571);
    // no trail once the page has scrolled down
    await glide(page, 100, 120, 1300, 140, 40);
    expect(await page.locator('[data-motion="tile"]').evaluateAll(els => els.filter(el => parseFloat(getComputedStyle(el).opacity) > 0.01).length)).toBe(0);
    await scrollTo(1314);   // the slide: Machine Learning on the left half, the photo over the pattern on the right
    await expect.poll(() => slab('photo')).toEqual([720, 32, 688, 414]);
    expect(await slab('ml')).toEqual([32, 32, 680, 836]);
    expect(await slab('pattern')).toEqual([720, 454, 688, 414]);
    expect(await opacityOf(page, '[data-slab="ml"] .homepage-trail__slab-title')).toBe(1);
    // Trading's slide: the chartreuse pattern over the hands at the left, Trading at the right
    await scrollTo(2400);
    await expect.poll(() => slab('trading')).toEqual([720, 32, 688, 836]);
    expect(await slab('pattern2')).toEqual([32, 32, 680, 414]);
    expect(await slab('photo2')).toEqual([32, 454, 336, 414]);   // the hands and the plum pattern side by side
    expect(await slab('pattern4')).toEqual([376, 454, 336, 414]);
    expect((await slab('ml'))[2]).toBe(0);
    expect(await opacityOf(page, '[data-slab="trading"] .homepage-trail__slab-title')).toBe(1);
    // Technology's slide: Technology at the left, the photo over the indigo pattern at the right
    await scrollTo(3300);
    await expect.poll(() => slab('tech')).toEqual([32, 32, 680, 836]);
    expect(await slab('photo3')).toEqual([720, 32, 688, 414]);
    expect(await slab('photo4')).toEqual([720, 454, 336, 414]);   // the laptop and the indigo pattern side by side (the reference frame)
    expect(await slab('pattern3')).toEqual([1064, 454, 344, 414]);
    expect((await slab('trading'))[2]).toBe(0);
    expect(await opacityOf(page, '[data-slab="tech"] .homepage-trail__slab-title')).toBe(1);
    // the end: the white card grows to fill the whole window, then fades into the dot field, gone light behind it
    await scrollTo(3924);
    await expect.poll(() => slab('pattern3')).toEqual([0, 0, 1440, 900]);
    await scrollTo(4400);
    await expect.poll(() => opacityOf(page, '[data-slab="pattern3"]')).toBe(0);
    expect(await opacityOf(page, '.page-intro-pattern__lights')).toBe(0);   // light
    expect(Math.round((await page.locator('.homepage-trail__field').boundingBox())!.y)).toBe(0);   // the field held to the window
  });

  test('v6 opening: the logo alone for a beat, then the headline scrambles in with the card preset and the cards follow; no trail until then', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(withVersion('v6'));
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    // the beat: the full logo, nothing else (the opening's circle of pictures starts 400ms in)
    expect(await opacityOf(page, '.homepage-trail__intro')).toBeGreaterThan(0.9);
    expect(await opacityOf(page, '.homepage-trail__headline')).toBe(0);
    expect(await opacityOf(page, '[data-slab="ml"]')).toBe(0);
    // the circle the trail draws by itself, just before the headline
    await expect.poll(() => page.locator('[data-motion="tile"]').evaluateAll(els => els.filter(el => parseFloat(getComputedStyle(el).opacity) > 0.01).length), { intervals: [50] }).toBeGreaterThan(2);
    // then the headline (its letters resolving to the real text) and the cards
    await expect.poll(() => opacityOf(page, '.homepage-trail__headline'), { timeout: 4000 }).toBe(1);
    await expect.poll(() => opacityOf(page, '[data-slab="tech"]'), { timeout: 4000 }).toBe(1);
    await expect(page.locator('[data-motion="headline-line-1"]')).toHaveText('We believe deep learning is the');
    expect(await opacityOf(page, '.homepage-trail__intro')).toBe(0);
  });

  test('v8: v6\'s opening without the scramble: the headline comes in with its real text', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(withVersion('v8'));
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    await expect.poll(() => opacityOf(page, '.homepage-trail__headline'), { intervals: [50], timeout: 4000 }).toBeGreaterThan(0.05);
    await expect(page.locator('[data-motion="headline-line-1"]')).toHaveText('We believe deep learning is the');   // already the real text as it appears
    await expect.poll(() => opacityOf(page, '[data-slab="tech"]'), { timeout: 4000 }).toBe(1);
  });
});

