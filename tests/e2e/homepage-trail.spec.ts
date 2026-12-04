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
    await expect.poll(() => slab('pattern')).toEqual([611, 551, 495, 317]);
    expect(await slab('photo')).toEqual([611, 226, 495, 317]);   // the photo comes in with the pattern, over it
    expect(await opacityOf(page, '[data-slab="trading"] .homepage-trail__slab-small')).toBe(0);   // the cards' text goes while they move
    expect((await slab('tech'))[2]).toBe(143);
    expect((await slab('ml'))[2]).toBe(571);
    // no trail once the page has scrolled down
    await glide(page, 100, 120, 1300, 140, 40);
    expect(await page.locator('[data-motion="tile"]').evaluateAll(els => els.filter(el => parseFloat(getComputedStyle(el).opacity) > 0.01).length)).toBe(0);
    await scrollTo(1200);   // the slide: Machine Learning on the left half, the photo over the pattern on the right
    await expect.poll(() => slab('photo')).toEqual([720, 32, 688, 414]);
    expect(await slab('ml')).toEqual([32, 32, 680, 836]);
    expect(await slab('pattern')).toEqual([720, 454, 688, 414]);
    await expect.poll(() => opacityOf(page, '[data-slab="ml"] .homepage-trail__slab-title')).toBe(1);
    // Trading's slide: the chartreuse pattern over the hands at the left, Trading at the right
    await scrollTo(2060);
    await expect.poll(() => slab('trading')).toEqual([720, 32, 688, 836]);
    expect(await slab('pattern2')).toEqual([32, 32, 680, 414]);
    expect(await slab('photo2')).toEqual([32, 454, 336, 414]);   // the hands and the plum pattern side by side
    expect(await slab('pattern4')).toEqual([376, 454, 336, 414]);
    expect((await slab('ml'))[2]).toBe(0);
    await expect.poll(() => opacityOf(page, '[data-slab="trading"] .homepage-trail__slab-title')).toBe(1);
    // Technology's slide: Technology at the left, the photo over the indigo pattern at the right
    await scrollTo(2950);
    await expect.poll(() => slab('tech')).toEqual([32, 32, 680, 836]);
    // the right-hand places: the top and the two below it side by side (the reference frame); which is the white card changes on each load
    const places = [await slab('photo3'), await slab('photo4'), await slab('pattern3')].map(r => r.join(',')).sort();
    expect(places).toEqual(['1064,454,344,414', '720,32,688,414', '720,454,336,414']);
    expect((await slab('trading'))[2]).toBe(0);
    expect(await opacityOf(page, '[data-slab="tech"] .homepage-trail__slab-title')).toBe(1);
    // the end: the white card grows to fill the whole window, then fades into the dot field, gone light behind it
    await scrollTo(3627);
    await expect.poll(() => slab('pattern3')).toEqual([0, 0, 1440, 900]);
    await scrollTo(4100);
    await expect.poll(() => opacityOf(page, '[data-slab="pattern3"]')).toBe(0);
    expect(await opacityOf(page, '.page-intro-pattern__lights')).toBe(0);   // light
    expect(Math.round((await page.locator('.homepage-trail__field').boundingBox())!.y)).toBe(0);   // the field held to the window
  });

  test('v6 opening: the logo alone for a beat, then the headline line by line with the text preset (no scramble) and the cards follow; no trail until then', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(withVersion('v6'));
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    // the beat: the full logo, nothing else (the opening's circle of pictures starts 400ms in)
    expect(await opacityOf(page, '.homepage-trail__intro')).toBeGreaterThan(0.9);
    expect(await opacityOf(page, '.homepage-trail__line >> nth=0')).toBe(0);
    expect(await opacityOf(page, '[data-slab="ml"]')).toBe(0);
    // the circle the trail draws by itself, just before the headline
    await expect.poll(() => page.locator('[data-motion="tile"]').evaluateAll(els => els.filter(el => parseFloat(getComputedStyle(el).opacity) > 0.01).length), { intervals: [50] }).toBeGreaterThan(2);
    // then the headline line by line (its letters resolving to the real text) and the cards
    // (caught as the first line comes in: the second is behind it)
    await expect.poll(async () => { const [a, b] = await page.locator('.homepage-trail__line').evaluateAll(els => els.map(el => parseFloat(getComputedStyle(el).opacity))); return a! > 0.15 && a! < 1 ? b! < a! : 'waiting'; }, { intervals: [16], timeout: 4000 }).toBe(true);
    await expect.poll(() => opacityOf(page, '.homepage-trail__line >> nth=1'), { timeout: 4000 }).toBe(1);
    await expect.poll(() => opacityOf(page, '[data-slab="tech"]'), { timeout: 4000 }).toBe(1);
    await expect(page.locator('.homepage-trail__line').first()).toHaveText('We believe deep learning is the');
    expect(await opacityOf(page, '.homepage-trail__intro')).toBe(0);
  });

  test('v8: v6\'s opening without the scramble: the headline comes in with its real text', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(withVersion('v8'));
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    await expect.poll(() => opacityOf(page, '.homepage-trail__headline'), { intervals: [50], timeout: 4000 }).toBeGreaterThan(0.05);
    await expect(page.locator('.homepage-trail__line').first()).toHaveText('We believe deep learning is the');   // already the real text as it appears
    await expect.poll(() => opacityOf(page, '[data-slab="tech"]'), { timeout: 4000 }).toBe(1);
  });

  test('v6: the bento\'s colours, patterns, photos and the white card\'s place are drawn again on each load', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const look = async () => {
      await page.goto(withVersion('v6'));
      await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
      return page.evaluate(() => {
        const q = (s: string) => document.querySelector<HTMLElement>(s)!;
        return [q('[data-slab="ml"]').style.backgroundColor, q('[data-slab="trading"]').style.backgroundColor, q('[data-slab="tech"]').style.backgroundColor,
          q('[data-slab="pattern"] img').getAttribute('src'), q('[data-slab="photo"] img').getAttribute('src'), q('[data-slab="pattern3"]').style.left].join('|');
      });
    };
    const first = await look();
    expect(first.split('|').slice(0, 3).every(c => c.startsWith('rgb'))).toBe(true);   // a colour set on each card
    expect(new Set(first.split('|').slice(0, 3)).size).toBe(3);   // three different colours
    // by theme: the three cards and the first slide's pattern are theme 1's four colours; Trading's two patterns are theme 2's (the Figma themes)
    const hue: Record<string, string> = { 1: 'indigo', 2: 'coral', 3: 'periwinkle', 4: 'green', 5: 'coral', 6: 'chartreuse', 7: 'plum', 8: 'sage' };
    const cardHue: Record<string, string> = { 'rgb(245, 120, 83)': 'coral', 'rgb(140, 151, 241)': 'periwinkle', 'rgb(46, 117, 96)': 'green', 'rgb(214, 222, 101)': 'chartreuse', 'rgb(146, 196, 130)': 'sage', 'rgb(93, 56, 107)': 'plum', 'rgb(84, 75, 163)': 'indigo', 'rgb(203, 126, 215)': 'orchid' };
    const patternHues = await page.evaluate(() => ['pattern', 'pattern2', 'pattern4'].map(n => /accent-(\d+)/.exec(document.querySelector(`[data-slab="${n}"] img`)!.getAttribute('src')!)![1]));
    const theme1 = [...first.split('|').slice(0, 3).map(c => cardHue[c]), hue[patternHues[0]!]].sort();
    expect(theme1).toEqual(['chartreuse', 'coral', 'green', 'periwinkle']);
    expect(['periwinkle', 'chartreuse', 'plum', 'sage']).toEqual(expect.arrayContaining([hue[patternHues[1]!], hue[patternHues[2]!]]));
    expect(hue[patternHues[1]!]).not.toBe(hue[patternHues[2]!]);
    expect([hue[patternHues[1]!], hue[patternHues[2]!]]).not.toContain(cardHue[first.split('|')[0]!]);   // nor the colour of Machine Learning's card, which they pass
    // Trading and Technology keep their colours on their slides: colours their two themes share
    expect(['chartreuse', 'periwinkle']).toContain(cardHue[first.split('|')[1]!]);
    expect(cardHue[first.split('|')[2]!]).toBe('chartreuse');
    let differs = false;
    for (let i = 0; i < 4 && !differs; i++) differs = (await look()) !== first;
    expect(differs).toBe(true);
    expect(await page.locator('[data-slab="pattern3"]').evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(245, 244, 242)');   // the white card is always white
  });

  test('page version v20 (trail v9): the homepage waits, hidden, while the white panel comes up on its margins, stops 32px from every edge and snaps to the window; then the page goes back to the top and the homepage comes in', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?view=page&page=homepage&pv=v20&preview=1');
    await expect(page.locator('.homepage-trail[data-trail-panel]')).toHaveCount(1, { timeout: 15000 });
    const held = () => page.locator('.lab-page-item--held').count();
    expect(await held()).toBeGreaterThan(4);   // the menu, the header, the title, the bento and the rest are held by the trail
    const sheet = () => page.locator('[data-slab="page"]').evaluate(el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width].map(Math.round); });
    expect((await sheet())[1]).toBeGreaterThanOrEqual(900);   // not seen on load: below the window
    await page.waitForTimeout(3900);   // the opening plays (the logo, the circle, the headline), then the panel peeks in, and the page's scroll lock lets go
    expect(await sheet()).toEqual([32, 788, 1376]);   // it peeks along the bottom, 32px from the sides
    expect(await page.locator('[data-slab="page"]').evaluate(el => getComputedStyle(el).borderBottomLeftRadius)).toBe('0px');   // square at the bottom
    const scrollTo = (y: number) => page.locator('.lab-page-viewport').evaluate((el, y) => { el.scrollTop = y; }, y);
    await scrollTo(394);   // half way: it rises with the page, still 32px from the sides
    await expect.poll(sheet).toEqual([32, 394, 1376]);
    expect(await held()).toBeGreaterThan(4);
    await scrollTo(900);   // at the top: it stops 32px from every edge, its corners round, and holds a beat
    await expect.poll(() => page.locator('[data-slab="page"]').evaluate(el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).concat(getComputedStyle(el).borderBottomLeftRadius === '24px' ? 1 : 0); })).toEqual([32, 32, 1376, 836, 1]);
    expect(await held()).toBeGreaterThan(4);
    await expect.poll(held).toBe(0);   // then it snaps to the whole window and the homepage is let in, from the top
    // the rest of the fling does not carry the page down: it is held at the top while the homepage comes in
    await page.mouse.move(720, 450);
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 300); await page.waitForTimeout(60); }
    expect(await page.locator('.lab-page-viewport').evaluate(el => el.scrollTop)).toBe(0);
    await expect.poll(() => page.locator('.lab-page-item[data-component-id="header"]').evaluate(el => getComputedStyle(el).visibility)).toBe('visible');
  });

  test('v20: a click on the peeking panel brings it up as the scroll does: it lands 32px from every edge, then snaps and the homepage comes in', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?view=page&page=homepage&pv=v20&preview=1');
    await expect(page.locator('.homepage-trail[data-trail-panel]')).toHaveCount(1, { timeout: 15000 });
    await page.waitForTimeout(3900);
    const sheet = page.locator('[data-slab="page"]');
    await expect.poll(() => sheet.evaluate(el => Math.round(el.getBoundingClientRect().top))).toBe(788);   // peeking
    await page.mouse.click(720, 860);
    await expect.poll(() => sheet.evaluate(el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); })).toEqual([32, 32, 1376, 836]);
    await expect.poll(() => page.locator('.lab-page-item--held').count()).toBe(0);
  });

  test('page version v19 (trail v10): the logo, then the headline, then the three focus areas fill the window one after another; no trail; the scroll forms the slides', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?view=page&page=homepage&pv=v19&preview=1');
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    expect(await opacityOf(page, '.homepage-trail__intro')).toBeGreaterThan(0.9);   // the logo, alone
    expect(await opacityOf(page, '.homepage-trail__line >> nth=0')).toBeLessThan(0.05);
    await expect.poll(() => opacityOf(page, '.homepage-trail__line >> nth=1'), { timeout: 4000 }).toBeGreaterThan(0.9);   // then the headline, line by line
    expect(await page.locator('.homepage-trail__headline [data-scramble]').count()).toBe(0);   // the text preset, no scramble
    await expect.poll(() => opacityOf(page, '.homepage-trail__headline'), { timeout: 4000 }).toBeLessThan(0.05);   // which goes as the cards come in
    await page.waitForTimeout(1500);
    const slab = (name: string) => page.locator(`[data-slab="${name}"]`).evaluate(el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
    // the bento fills the window as the v15 bento: a card a third of the column over a tall photo, then flipped, then as the first (32px from the edges, 8px apart)
    expect(await slab('ml')).toEqual([32, 32, 453, 276]);
    expect(await slab('lead1')).toEqual([32, 316, 453, 552]);
    expect(await slab('lead2')).toEqual([493, 32, 453, 552]);
    expect(await slab('trading')).toEqual([493, 592, 453, 276]);
    expect(await slab('tech')).toEqual([955, 32, 453, 276]);
    expect(await slab('lead3')).toEqual([955, 316, 453, 552]);
    expect(await opacityOf(page, '[data-slab="ml"] .homepage-trail__slab-small')).toBe(1);
    // no trail
    await glide(page, 100, 300, 1300, 340, 40);
    expect(await page.locator('[data-motion="tile"]').evaluateAll(els => els.filter(el => parseFloat(getComputedStyle(el).opacity) > 0.01).length)).toBe(0);
    // the scroll forms Machine Learning's slide from there
    await page.locator('.lab-page-viewport').evaluate(el => { el.scrollTop = 1100; });
    await expect.poll(() => slab('ml')).toEqual([32, 32, 680, 836]);   // Machine Learning's card has grown down to the whole height
    expect((await slab('trading'))[2]).toBe(0);
    expect((await slab('lead1'))[3]).toBe(0);
  });

  test('v19: once the white card fills the window, the page goes back to the top and the homepage comes in under it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?view=page&page=homepage&pv=v19&preview=1');
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    await page.waitForTimeout(3300);
    await page.keyboard.press('r');   // after a replay too (the lab builds the page again: the trail it replaced must not move the page)
    await page.waitForTimeout(3300);
    await expect(page.locator('.lab-page-item--held')).not.toHaveCount(0);   // the homepage waits, hidden
    await page.mouse.move(700, 450);
    for (let i = 0; i < 80 && !(await page.locator('[data-trail-released]').count()); i++) { await page.mouse.wheel(0, 100); await page.waitForTimeout(40); }
    await expect(page.locator('[data-trail-released]')).toHaveCount(1);
    await expect(page.locator('.lab-page-item--held')).toHaveCount(0);
    expect(await page.locator('.lab-page-viewport').evaluate(el => el.scrollTop)).toBe(0);
    await expect.poll(() => opacityOf(page, '[data-slab="pattern3"]')).toBeLessThan(0.05);   // the white card fades into the field
  });

  test('v19: in the slides, a click on a focus area\'s card zooms it to fill the window, then it fades to the white page with its dots', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?view=page&page=homepage&pv=v19&preview=1');
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    await page.waitForTimeout(3300);
    await page.locator('.lab-page-viewport').evaluate(el => { el.scrollTop = 1200; });
    const ml = page.locator('[data-slab="ml"]');
    await expect.poll(() => ml.evaluate(el => Math.round(el.getBoundingClientRect().width))).toBe(680);   // Machine Learning's slide
    const box = (await ml.boundingBox())!;
    await page.mouse.click(box.x + 200, box.y + 300);
    await expect(page.locator('[data-trail-navigated]')).toHaveCount(1);
    // it fills the window, then fades out over the light dot field
    await expect.poll(() => ml.evaluate(el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }), { timeout: 4000 }).toEqual([0, 0, 1440, 900]);
    await expect.poll(() => opacityOf(page, '[data-slab="ml"]'), { timeout: 4000 }).toBeLessThan(0.05);
    expect(await page.locator('.lab-page-viewport').evaluate(el => getComputedStyle(el).overflowY)).toBe('hidden');   // and the page holds there
  });

  test('v18: a peeking card clicked before scrolling glides the page to its slide, the cards moving into the bento', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?view=page&page=homepage&pv=v18&preview=1');
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    await page.waitForTimeout(4500);
    const trading = page.locator('[data-slab="trading"]');
    const box = (await trading.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, Math.min(890, box.y + 40));
    await expect.poll(() => trading.evaluate(el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }), { timeout: 6000 }).toEqual([720, 32, 688, 836]);   // Trading's slide
    await expect.poll(() => opacityOf(page, '[data-slab="trading"] .homepage-trail__slab-title')).toBe(1);   // its title and text are in
    expect(await opacityOf(page, '[data-slab="trading"] .homepage-trail__slab-body')).toBe(1);
  });

  test('v19: a card of the first bento, clicked, glides the page to its slide', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?view=page&page=homepage&pv=v19&preview=1');
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    await page.waitForTimeout(4500);
    const trading = page.locator('[data-slab="trading"]');
    const box = (await trading.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => trading.evaluate(el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }), { timeout: 6000 }).toEqual([720, 32, 688, 836]);
  });

  test('v19: after a card has been clicked, a replay scrolls again (the old scene lets go of the page)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?view=page&page=homepage&pv=v19&preview=1');
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    await page.waitForTimeout(3300);
    const viewport = page.locator('.lab-page-viewport');
    await viewport.evaluate(el => { el.scrollTop = 1200; });
    const ml = page.locator('[data-slab="ml"]');
    await expect.poll(() => ml.evaluate(el => Math.round(el.getBoundingClientRect().width))).toBe(680);
    const box = (await ml.boundingBox())!;
    await page.mouse.click(box.x + 200, box.y + 300);
    await expect(page.locator('[data-trail-navigated]')).toHaveCount(1);
    await page.waitForTimeout(1200);
    await page.keyboard.press('r');
    await expect(page.locator('[data-trail-navigated]')).toHaveCount(0);
    await page.waitForTimeout(4500);   // (the opening, while the page holds still)
    await page.mouse.move(700, 450);
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(60); }
    await expect.poll(() => viewport.evaluate(el => el.scrollTop)).toBeGreaterThan(300);
  });

  test('v19: the bento fills the window\'s height, measured again when the window changes', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?view=page&page=homepage&pv=v19&preview=1');
    await expect(page.locator('.homepage-trail[data-trail-scroll]')).toHaveCount(1, { timeout: 15000 });
    await page.waitForTimeout(3300);
    const ml = () => page.locator('[data-slab="ml"]').evaluate(el => { const r = el.getBoundingClientRect(); return [r.top, r.height].map(Math.round); });
    const lead = () => page.locator('[data-slab="lead1"]').evaluate(el => { const r = el.getBoundingClientRect(); return Math.round(r.bottom); });
    expect(await ml()).toEqual([32, 276]);
    expect(await lead()).toBe(868);
    await page.setViewportSize({ width: 1440, height: 1100 });
    await expect.poll(lead).toBe(1068);   // 32px from the bottom of the taller window
    expect(await ml()).toEqual([32, 343]);   // still a third of the column
  });
});

