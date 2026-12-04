import * as THREE from 'three';
import type { ProjectTrigger } from '../lab/lib/project-triggers.js';
import { PRESETS } from '../lab/lib/entrance-presets.js';
import { AccentPainter, accentForTint } from '../components/homepage-trail/accent-pattern.js';

// curve-gallery: a 3D scene (Three.js) in which the camera flies along a closed curve through hundreds of small cards and pictures, after the Codrops Curve
// Gallery (gaspoorf/curve-gallery). As there:
// - the curve is a closed Catmull-Rom spline through `path` (points in Blender units, [x, y, z], scaled by 16: the format of a path exported from Blender);
// - `count` planes sit along it, evenly by its parameter, each pushed off it a little to one side (up to 1 unit) and in depth (up to 0.75), each drawing one of
//   the component's tiles (in turn) with rounded corners: a card (a tile that is not an image) and a pattern tile (data-tint) square, a photo 1:1, 2:3 or 16:9 (picked by a seeded random,
//   so the same each time), every plane about as big in area, 0.18 to 0.4 units on the side of a square of its area; a picture is cropped to cover its shape;
// - the camera sits 10 units above the curve and looks straight down it (60 degree view); planes far from it are faint and come in as it nears them (the
//   reference does this with fog in its background colour; here each plane's opacity follows its distance, so the dot field shows through the far ones);
// - planes stack by their distance to the camera (the nearest on top, re-sorted every frame), not by their depth alone, which is nearly the same for all;
// - a plane the camera nears grows, up to 14 times, as 1 + f^3 x 13 where f = 1 - its distance to the camera's line / 5.5 (eased: closing a share a frame).
// Here the page's scroll moves the camera (the reference uses the wheel, with no page to scroll): through the scene (`length` windows) the camera goes once
// round the loop, against the curve's own direction as the reference does, eased towards the scroll (`smooth` of the gap a frame), while the stage holds still.
// With `sections`, the scroll is split into that many parts (equal ones, or starting where `breaks` says: how far through the scroll each part after the first
// begins, 0 to 1, so the parts can follow the path's own shape, a ring each), one card for each (the elements named `section`, in order), which build up as the camera
// goes: the first comes in as the scene opens, and as the camera crosses into each next part, its card comes in (the entrance preset `preset`) beside the ones
// already there, quickly, not with the scroll; scrolling back, the cards of the parts left behind go out (the preset in reverse, with the `exit` easing). A click on a card glides the page to the start of its part, and the camera follows along the path. With `allCards: true` every card is there from the opening
// (one after another, 120ms apart) and stays, so a click can go forward as well as back. The planes in each part of the loop draw only the tiles of that part (a tile
// with data-section="n", counting from 0) and those with no data-section (in every part).
//   { on: 'curve-gallery', canvas: 'gallery', tile: 'tile', path: [[x, y, z], ...], count: 500, length: 4, smooth: 0.06,
//     section: 'section-card', sections: ['Machine Learning', 'Trading', 'Technology'], breaks: [0.32, 0.63], preset: 'card', exit: 'easing.productive-exit' }
//        canvas = the data-motion name of the element the scene draws in; tile = the data-motion name of the images to draw (cards are read for their colour and label)
// What it needs of the component's CSS: the stage `position: sticky` in a scene that is `--curve-gallery-distance` taller than the window
// (`--curve-gallery-window`), both set by this trigger, which also sets `data-curve-gallery` on the root.
type Settings = { on: 'curve-gallery'; canvas: string; tile: string; path: number[][]; count?: number; length?: number; smooth?: number; section?: string; sections?: string[]; breaks?: number[]; preset?: string; exit?: string; allCards?: boolean; opening?: string; headline?: string };

const SCALE = 16, CAM_Z = 10, FOV = 60;
/** A plane right under the camera (NEAR, its height above the curve) is fully there; further away it is fainter all the way, gone at FAR: the furthest the most transparent. */
const FADE = { near: 10, far: 36, curve: 1.6 };
const LATERAL = 1.3, DEPTH = 0.9, SIZE = [0.18, 0.4] as const;   // (a little more room between the planes in a part than at first: 1 and 0.75)
const FOCUS_DIST = 5.5, MAX_SCALE = 14, Z_GATE = 11, SCALE_EASE = 0.15;
/** The longest side a tile is drawn at: about the most a plane fills on screen at its largest (14 times, near the camera) on a 2x screen, so it stays sharp. */
const TILE_MAX = 1152;
/** A pattern tile (data-tint) is the live accent pattern of its colour (light leaks, components/homepage-trail/accent-pattern.ts), drawn into a canvas of
 *  LIVE.px square as if the tile were LIVE.size px (the generator's card scale), one for each colour shared by all its tiles, redrawn LIVE.fps times a second. */
const LIVE = { px: 384, size: 511, fps: 30 };
/** A card is drawn square at this size; as the component lays it out (300px wide) it is drawn this many times bigger. */
const CARD = 768, CARD_SCALE = CARD / 300;
/** The shapes a picture can take (width over height), and how round the corners are (a share of the plane's shorter side). */
const PICTURE_ASPECTS = [1, 2 / 3, 16 / 9];
const CORNER = 0.08;

const clamp = (n: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, n));
/** A duration token or literal as milliseconds, and an easing token or literal as a CSS easing. */
const msOf = (value: string, raw: Record<string, unknown>): number => parseFloat(String(value in raw ? raw[value] : value)) || 0;
function easingOf(value: string, raw: Record<string, unknown>): string {
  const v = value in raw ? raw[value] : value;
  return Array.isArray(v) ? `cubic-bezier(${v.join(', ')})` : String(v);
}
const wrap = (n: number): number => ((n % 1) + 1) % 1;

/** The element the page scrolls in: the nearest ancestor that is a scroll container (the lab's page window, which is `hidden` while a page with lockScroll opens), else the page itself. */
function scrollerOf(element: HTMLElement): HTMLElement | Window {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const overflow = getComputedStyle(parent).overflowY;
    if (overflow === 'auto' || overflow === 'scroll' || overflow === 'hidden') return parent;
  }
  return window;
}

/** One tile drawn into a canvas at its own shape (the planes crop it and round its corners): a picture at its natural shape, a pattern tile (a picture with
 *  data-tint: the tint, with the picture's dark parts drawn on it in the tint darkened by 51 on each channel, as Figma's exports of the tiles have it: the
 *  colour itself between the stripes, never lightened), or a card, square (its colour and label). */
function drawTile(source: HTMLElement): { canvas: HTMLCanvasElement; aspect: number; square: boolean } {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  if (source instanceof HTMLImageElement) {
    const iw = source.naturalWidth || TILE_MAX, ih = source.naturalHeight || TILE_MAX, s = Math.min(1, TILE_MAX / Math.max(iw, ih));
    c.width = Math.round(iw * s); c.height = Math.round(ih * s);
    const tint = source.dataset.tint;
    g.imageSmoothingQuality = 'high';
    if (tint) {
      g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height);
      // the stripes: the picture's darkness as a mask, filled with the darker tint
      const stripes = document.createElement('canvas');
      stripes.width = c.width; stripes.height = c.height;
      const s = stripes.getContext('2d')!;
      s.drawImage(source, 0, 0, c.width, c.height);
      const pixels = s.getImageData(0, 0, c.width, c.height), d = pixels.data;
      const [r, gr, b] = [1, 3, 5].map(n => Math.max(0, parseInt(tint.slice(n, n + 2), 16) - 51));
      for (let i = 0; i < d.length; i += 4) { const alpha = 255 - d[i]!; d[i] = r!; d[i + 1] = gr!; d[i + 2] = b!; d[i + 3] = alpha; }
      s.putImageData(pixels, 0, 0);
      g.drawImage(stripes, 0, 0);
    } else {
      g.drawImage(source, 0, 0, c.width, c.height);
    }
    return { canvas: c, aspect: c.width / c.height, square: Boolean(tint) };   // a pattern tile is square, a photo takes one of the shapes
  }
  c.width = CARD; c.height = CARD;
  const style = getComputedStyle(source), label = source.textContent?.trim() ?? '';
  const labelStyle = getComputedStyle(source.firstElementChild ?? source);
  g.fillStyle = style.backgroundColor; g.fillRect(0, 0, CARD, CARD);
  g.fillStyle = labelStyle.color; g.textBaseline = 'top';
  g.font = `${labelStyle.fontWeight} ${parseFloat(labelStyle.fontSize) * CARD_SCALE}px ${labelStyle.fontFamily}`;
  g.fillText(label, 24 * CARD_SCALE, 24 * CARD_SCALE);
  return { canvas: c, aspect: 1, square: true };
}

/** A flat rounded rectangle, w by h, whose texture coordinates show the middle of an image of aspect `image` cropped to cover it. */
function roundedPlane(w: number, h: number, image: number): THREE.BufferGeometry {
  const r = Math.min(w, h) * CORNER, x = -w / 2, y = -h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  const geometry = new THREE.ShapeGeometry(shape, 6);
  // cover: the image is cut to the plane's shape, keeping its middle
  const plane = w / h, uw = plane < image ? plane / image : 1, vh = plane > image ? image / plane : 1;
  const pos = geometry.attributes.position!, uv = geometry.attributes.uv!;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (1 - uw) / 2 + (pos.getX(i) / w + 0.5) * uw, (1 - vh) / 2 + (pos.getY(i) / h + 0.5) * vh);
  uv.needsUpdate = true;
  return geometry;
}

const loaded = (img: HTMLImageElement): Promise<void> => (img.complete && img.naturalWidth ? Promise.resolve() : img.decode().catch(() => undefined));

const trigger: ProjectTrigger = {
  name: 'curve-gallery',

  validate(settings, { id }) {
    const { canvas, tile, path, count, length, smooth } = settings as unknown as Partial<Settings>;
    for (const [name, value] of [['canvas', canvas], ['tile', tile]] as const) {
      if (typeof value !== 'string' || !/^[a-z][a-z0-9-]*$/.test(value)) throw new Error(`${id} curve-gallery trigger needs "${name}": a data-motion name`);
    }
    if (!Array.isArray(path) || path.length < 4 || !path.every(p => Array.isArray(p) && p.length === 3 && p.every(n => typeof n === 'number'))) throw new Error(`${id} curve-gallery "path" is the curve's points, [x, y, z] in Blender units, at least 4`);
    for (const [name, value] of [['count', count], ['length', length]] as const) {
      if (value !== undefined && (typeof value !== 'number' || value <= 0)) throw new Error(`${id} curve-gallery "${name}" must be a number above 0`);
    }
    if (smooth !== undefined && (typeof smooth !== 'number' || smooth <= 0 || smooth > 1)) throw new Error(`${id} curve-gallery "smooth" is the share of the gap closed a frame, from 0 to 1, such as 0.06`);
    const { allCards, opening: openingAt, headline: headlineName } = settings as unknown as Partial<Settings>;
    if (openingAt !== undefined && typeof openingAt !== 'string') throw new Error(`${id} curve-gallery "opening" is when the scene and its cards come in, a duration token or a time ("2750ms")`);
    if (headlineName !== undefined && (typeof headlineName !== 'string' || !/^[a-z][a-z0-9-]*$/.test(headlineName))) throw new Error(`${id} curve-gallery "headline" is the data-motion name of the opening's headline, which goes as the scene comes`);
    if (allCards !== undefined && typeof allCards !== 'boolean') throw new Error(`${id} curve-gallery "allCards" is true (every section card is there from the opening and stays) or false (they build up as the camera goes)`);
    const { section, sections, breaks, preset, exit } = settings as unknown as Partial<Settings>;
    if (breaks !== undefined) {
      const ok = Array.isArray(breaks) && Array.isArray(sections) && breaks.length === sections.length - 1
        && breaks.every((b, i) => typeof b === 'number' && b > 0 && b < 1 && (i === 0 || b > breaks[i - 1]!));
      if (!ok) throw new Error(`${id} curve-gallery "breaks" is where each section after the first starts, as a share of the scroll from 0 to 1, rising, one fewer than "sections", such as [0.32, 0.63]`);
    }
    if (sections !== undefined) {
      if (!Array.isArray(sections) || sections.length === 0 || !sections.every(s => typeof s === 'string')) throw new Error(`${id} curve-gallery "sections" is the names of the parts of the scroll, such as ['Machine Learning', 'Trading', 'Technology']`);
      if (typeof section !== 'string' || !/^[a-z][a-z0-9-]*$/.test(section)) throw new Error(`${id} curve-gallery "sections" need "section": the data-motion name of the cards that show them, one each`);
      if (typeof preset !== 'string' || !(preset in PRESETS)) throw new Error(`${id} curve-gallery "sections" need "preset": an entrance preset in tokens/presets.json (${Object.keys(PRESETS).join(', ')})`);
      if (typeof exit !== 'string') throw new Error(`${id} curve-gallery "sections" need "exit": the easing the cards go out with (a token or literal)`);
    }
  },

  attach(settings, ctx) {
    const { canvas: canvasName, tile, path, count = 500, length = 4, smooth = 0.06, section, sections, breaks, preset = 'card', exit = 'easing.productive-exit', allCards = false, opening, headline } = settings as unknown as Settings;
    const root = ctx.el;
    const host = root.querySelector<HTMLElement>(`[data-motion="${canvasName}"]`);
    const sources = [...root.querySelectorAll<HTMLElement>(`[data-motion="${tile}"]`)];
    if (!host || sources.length === 0) return () => {};
    const scroller = scrollerOf(root);
    root.setAttribute('data-curve-gallery', '');
    let disposed = false;

    // the scene
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
    const curve = new THREE.CatmullRomCurve3(path.map(([x, y, z]) => new THREE.Vector3(x! * SCALE, y! * SCALE, z! * SCALE)), true, 'catmullrom', 0.5);
    const focusGate = (FOCUS_DIST * 1.5) / curve.getLength();

    // the planes: one material per tile (its texture), a geometry per size; each plane fixed in place, with its own scale eased towards its target
    const textures: THREE.Texture[] = [], materials: THREE.Material[] = [], geometries: THREE.BufferGeometry[] = [];
    const planes: { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial; t: number; scale: number }[] = [];
    // the part of the loop a plane is in: where the camera is when the scroll is that far through (the camera goes round backwards: t = 1 - progress)
    const parts = sections?.length ?? 1;
    const starts: number[] = breaks ?? Array.from({ length: parts - 1 }, (_, k) => (k + 1) / parts);
    const sectionAt = (progress: number): number => starts.filter(b => progress >= b).length;
    const partOf = (t: number): number => Math.min(parts - 1, sectionAt(wrap(1 - t)));
    type Tile = { texture: THREE.Texture; aspect: number; square: boolean };
    const tiles: Tile[] = [];
    // the live pattern tiles, by colour (LIVE)
    type Live = { ctx: CanvasRenderingContext2D; painter: AccentPainter; texture: THREE.CanvasTexture };
    const live = new Map<string, Live>();
    const paintLive = (entry: Live): void => {
      const scale = LIVE.px / LIVE.size;
      entry.ctx.setTransform(scale, 0, 0, scale, 0, 0);
      entry.painter.draw(entry.ctx, LIVE.size, LIVE.size);
      entry.texture.needsUpdate = true;
    };
    let liveClock = 0;
    const pools: Tile[][] = Array.from({ length: parts }, () => []);
    const used = Array.from({ length: parts }, () => 0);
    void Promise.all(sources.filter((s): s is HTMLImageElement => s instanceof HTMLImageElement).map(loaded)).then(() => {
      if (disposed) return;
      for (const source of sources) {
        const tint = source instanceof HTMLImageElement ? source.dataset.tint : undefined;
        if (tint) {
          // a pattern tile: the live pattern of its colour (one texture for every tile of that colour)
          let entry = live.get(tint);
          if (!entry) {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = LIVE.px;
            const texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
            textures.push(texture);
            entry = { ctx: canvas.getContext('2d')!, painter: new AccentPainter(accentForTint(tint), 7 + 13 * live.size), texture };
            live.set(tint, entry);
            paintLive(entry);
          }
          const tile: Tile = { texture: entry.texture, aspect: 1, square: true };
          tiles.push(tile);
          const section = source.dataset.section === undefined ? null : Number(source.dataset.section);
          for (let k = 0; k < parts; k++) if (section === null || section === k) pools[k]!.push(tile);
          continue;
        }
        const drawn = drawTile(source);
        const texture = new THREE.CanvasTexture(drawn.canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();   // sharp at a slant too
        textures.push(texture);
        const entry: Tile = { texture, aspect: drawn.aspect, square: drawn.square };
        tiles.push(entry);
        const section = source.dataset.section === undefined ? null : Number(source.dataset.section);
        for (let k = 0; k < parts; k++) if (section === null || section === k) pools[k]!.push(entry);
      }
      // a stable scatter (the same every time the scene is built), from a small seeded random
      let seed = 7;
      const random = (): number => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      const pos = new THREE.Vector3(), tangent = new THREE.Vector3();
      for (let i = 0; i < count; i++) {
        const t = i / count;
        curve.getPointAt(t, pos); curve.getTangentAt(t, tangent);
        const nx = -tangent.y, ny = tangent.x, lateral = (random() * 2 - 1) * LATERAL;
        const size = SIZE[0] + random() * (SIZE[1] - SIZE[0]);
        const part = partOf(t), pool = pools[part]!.length ? pools[part]! : tiles;
        const chosen = pool[used[part]!++ % pool.length]!;
        // its shape: a card or pattern tile square; a photo one of the three; its area that of a square of side `size`
        const aspect = chosen.square ? 1 : PICTURE_ASPECTS[Math.floor(random() * PICTURE_ASPECTS.length)]!;
        const geometry = roundedPlane(size * Math.sqrt(aspect), size / Math.sqrt(aspect), chosen.aspect);
        geometries.push(geometry);
        // a material each, so each plane can fade by its own distance; sorted back to front, and not hiding what is behind them
        const material = new THREE.MeshBasicMaterial({ map: chosen.texture, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 });
        materials.push(material);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(pos.x + nx * lateral, pos.y + ny * lateral, pos.z + (random() * 2 - 1) * DEPTH);
        scene.add(mesh);
        planes.push({ mesh, material, t, scale: 1 });
      }
      kick();
    });

    // the camera's place on the loop: eased towards the scroll
    let rest = { zoom: 1, windowTop: 0, distance: 1 };
    let target = 0, current = 0, frame = 0, previous = 0;
    const camPos = new THREE.Vector3();
    const render = (): boolean => {
      const t = wrap(1 - current);   // as the reference: the camera goes round the curve against its own direction
      curve.getPointAt(t, camPos);
      camera.position.set(camPos.x, camPos.y, camPos.z + CAM_Z);
      let settling = false;
      for (const p of planes) {
        const dx = p.mesh.position.x - camera.position.x, dy = p.mesh.position.y - camera.position.y;
        const dz = Math.abs(camera.position.z - p.mesh.position.z), distXY = Math.hypot(dx, dy);
        let dt = Math.abs(p.t - t); if (dt > 0.5) dt = 1 - dt;
        const focus = dt < focusGate && dz < Z_GATE && distXY < FOCUS_DIST;
        const goal = focus ? 1 + Math.pow(1 - distXY / FOCUS_DIST, 3) * (MAX_SCALE - 1) : 1;
        p.scale += (goal - p.scale) * SCALE_EASE;
        if (Math.abs(goal - p.scale) > 0.001) settling = true; else p.scale = goal;
        p.mesh.scale.setScalar(p.scale);
        const distance = p.mesh.position.distanceTo(camera.position);
        p.material.opacity = Math.pow(1 - clamp((distance - FADE.near) / (FADE.far - FADE.near)), FADE.curve);
        // stacked by distance to the camera, sideways as well as height: the nearest (the ones right under it, which are also the ones that grow) on top
        p.mesh.renderOrder = -Math.round(distance * 100);
      }
      renderer.render(scene, camera);
      return settling;
    };
    const loop = (time: number): void => {
      frame = 0;
      if (disposed) return;
      const dt = previous ? Math.min(4, (time - previous) / (1000 / 60)) : 1;
      previous = time;
      current += (target - current) * (1 - Math.pow(1 - smooth, dt));
      if (Math.abs(target - current) < 0.00005) current = target;
      showSection(current);
      // the live patterns move on (not under reduced motion, when they hold still)
      const moving = live.size > 0 && !ctx.reducedMotion();
      if (moving) {
        liveClock += dt / 60;
        if (liveClock >= 1 / LIVE.fps) { for (const entry of live.values()) { entry.painter.step(liveClock); paintLive(entry); } liveClock = 0; }
      }
      const settling = render();
      if (current !== target || settling || moving) frame = requestAnimationFrame(loop);
      else previous = 0;
    };
    const kick = (): void => { if (!frame && !disposed) frame = requestAnimationFrame(loop); };

    // the section the camera is in, by how far through the scroll it has got: its card comes in with the preset, the one before goes out with it reversed
    const cards = section ? [...root.querySelectorAll<HTMLElement>(`[data-motion="${section}"]`)] : [];
    const p = PRESETS[preset]!, raw = ctx.raw;
    const rise = msOf(p.rise, raw), from = p.scale ? msOf(p.scale, raw) : 1;   // (msOf reads any number: px for the rise, a share for the scale)
    const move = { ms: msOf(p.move.duration, raw), easing: easingOf(p.move.easing, raw) };
    const fade = p.fade ? { ms: msOf(p.fade.duration, raw), easing: easingOf(p.fade.easing, raw) } : move;
    const grow = p.scaleMove ? { ms: msOf(p.scaleMove.duration, raw), easing: easingOf(p.scaleMove.easing, raw) } : move;
    const exitEasing = easingOf(exit, raw);
    // A card's resting state is set on it (opacity 1 once in, 0 once out); the animations only carry it there and hold their first frame through a delay, so
    // nothing that cancels them (the lab resets the cards' hover and press players when the entrance ends) can leave the showing card hidden.
    const play = (el: HTMLElement, keyframes: Keyframe[], ms: number, easing: string, delay: number): void => {
      el.animate(keyframes, { duration: ms / ctx.playbackRate(), delay: delay / ctx.playbackRate(), easing, fill: 'backwards' });
    };
    const enter = (el: HTMLElement, delay: number): void => {
      el.getAnimations().forEach(a => a.cancel());
      el.style.opacity = '1';
      if (ctx.reducedMotion()) { play(el, [{ opacity: 0 }, { opacity: 1 }], Math.min(fade.ms, 150), 'linear', delay); return; }
      play(el, [{ opacity: 0 }, { opacity: 1 }], fade.ms, fade.easing, delay);
      play(el, [{ translate: `0 ${rise}px` }, { translate: '0 0' }], move.ms, move.easing, delay);
      play(el, [{ scale: String(from) }, { scale: '1' }], grow.ms, grow.easing, delay);
    };
    const leave = (el: HTMLElement): void => {
      const opacity = getComputedStyle(el).opacity;
      el.getAnimations().forEach(a => a.cancel());
      el.style.opacity = '0';
      if (ctx.reducedMotion()) { play(el, [{ opacity }, { opacity: 0 }], Math.min(fade.ms, 150), 'linear', 0); return; }
      play(el, [{ opacity }, { opacity: 0 }], fade.ms, exitEasing, 0);
      play(el, [{ translate: '0 0' }, { translate: `0 ${rise}px` }], move.ms, exitEasing, 0);
      play(el, [{ scale: '1' }, { scale: String(from) }], grow.ms, exitEasing, 0);
    };
    let shown = -1;   // the last card showing: every card up to it is
    // `opening`: the scene and its cards wait for the version's opening (the logo, then the headline): at that moment the scene fades in, the cards come in and
    // the headline goes (moving up as it fades, `headline`). A replay (the lab resets the component long after it opened) waits again; the reset at the end of
    // the version's own entrance, which comes before that moment, changes nothing.
    const headlineEl = headline ? root.querySelector<HTMLElement>(`[data-motion="${headline}"]`) : null;
    let opened = !opening, openTimer = 0, openScheduled = 0;
    const openAt = opening ? msOf(opening, ctx.raw) : 0;
    const openScene = (): void => {
      openTimer = 0;
      if (disposed) return;
      opened = true;
      const rate = ctx.playbackRate();
      host.style.opacity = '1';
      if (!ctx.reducedMotion()) host.animate([{ opacity: 0 }, { opacity: 1 }], { duration: move.ms / rate, easing: move.easing, fill: 'backwards' });
      if (headlineEl) {
        headlineEl.style.opacity = '0';
        if (!ctx.reducedMotion()) headlineEl.animate([{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: `translateY(-${rise}px)` }], { duration: 250 / rate, easing: exitEasing, fill: 'backwards' });
      }
      showSection(current);
      kick();
    };
    const waitForOpening = (): void => {
      opened = false; shown = -1;
      host.style.opacity = '0';
      if (headlineEl) { headlineEl.getAnimations().forEach(a => a.cancel()); headlineEl.style.removeProperty('opacity'); }
      cards.forEach(c => { c.getAnimations().forEach(a => a.cancel()); c.style.opacity = '0'; c.removeAttribute('data-active'); });
      window.clearTimeout(openTimer);
      openScheduled = performance.now();
      openTimer = window.setTimeout(openScene, openAt / ctx.playbackRate());
    };
    const showSection = (progress: number): void => {
      if (!opened || !cards.length || !sections?.length) return;
      // `allCards`: every card is there from the opening (one after another, 120ms apart) and stays, whatever the scroll
      if (allCards) { if (shown < 0) { shown = cards.length - 1; cards.forEach((c, k) => { enter(c, k * 120); c.setAttribute('data-active', ''); }); } return; }
      const index = Math.min(sections.length - 1, cards.length - 1, sectionAt(clamp(progress)));
      if (index === shown) return;
      const before = shown;
      shown = index;
      // further on: the cards of the parts reached come in, one after another if the scroll jumped past several
      for (let k = before + 1, n = 0; k <= index; k++, n++) { enter(cards[k]!, n * fade.ms * 0.5); cards[k]!.setAttribute('data-active', ''); }
      // further back: the cards of the parts left behind go out
      for (let k = before; k > index; k--) { leave(cards[k]!); cards[k]!.removeAttribute('data-active'); }
    };
    if (opening) waitForOpening(); else showSection(0);
    // the lab cancels every animation in the component when its entrance ends (and on a replay): bring the current part's card in again then (`opening`: wait
    // again on a replay; the end of the version's entrance, before the opening's moment, changes nothing)
    const stopReset = ctx.onReset(() => {
      // (a replay is someone pressing Play or R, well after the opening; the end of the version's entrance comes within it, even on a slow machine)
      if (opening) { if (performance.now() - openScheduled > openAt / ctx.playbackRate() + 2500) waitForOpening(); return; }
      shown = -1; cards.forEach(c => { c.getAnimations().forEach(a => a.cancel()); c.style.opacity = '0'; c.removeAttribute('data-active'); }); showSection(current);
    });
    const update = (): void => {
      const p = clamp(-(root.getBoundingClientRect().top - rest.windowTop) / rest.zoom / rest.distance);
      target = ctx.reducedMotion() ? 0 : p;
      if (ctx.reducedMotion()) current = target;
      kick();
    };
    const measure = (): void => {
      const zoom = root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1;
      const view = scroller instanceof Window ? { h: window.innerHeight, top: 0 } : { h: scroller.clientHeight, top: scroller.getBoundingClientRect().top };
      const windowH = view.h / zoom;
      root.style.setProperty('--curve-gallery-window', `${windowH}px`);
      root.style.setProperty('--curve-gallery-distance', `${windowH * length}px`);
      rest = { zoom, windowTop: view.top, distance: windowH * length };
      const w = host.clientWidth || 1, h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      update();
    };
    const onScroll = (): void => update();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    // a click on a section's card takes the camera along the path to the start of that part: the page glides to where the part begins (a hair past it, so its
    // card is the one showing) and the camera follows, eased as it always is
    const goToPart = (k: number): void => {
      const progress = k === 0 ? 0 : Math.min(1, (starts[k - 1] ?? 0) + 0.01);
      const desiredTop = rest.windowTop - progress * rest.zoom * rest.distance;
      const by = root.getBoundingClientRect().top - desiredTop;
      const behavior: ScrollBehavior = ctx.reducedMotion() ? 'auto' : 'smooth';
      if (scroller instanceof Window) window.scrollBy({ top: by, behavior }); else scroller.scrollBy({ top: by, behavior });
    };
    const onCardClick = cards.map((card, k) => { const on = (): void => goToPart(k); card.addEventListener('click', on); return () => card.removeEventListener('click', on); });
    let pending = 0;
    const remeasure = (): void => { if (!pending) pending = requestAnimationFrame(() => { pending = 0; measure(); }); };
    const resized = new ResizeObserver(remeasure);
    resized.observe(root);
    resized.observe(host);
    if (!(scroller instanceof Window)) resized.observe(scroller);
    window.addEventListener('resize', remeasure);
    measure();
    current = target;

    return () => {
      disposed = true;
      scroller.removeEventListener('scroll', onScroll);
      onCardClick.forEach(off => off());
      window.removeEventListener('resize', remeasure);
      resized.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(pending);
      stopReset();
      window.clearTimeout(openTimer); host.style.removeProperty('opacity'); host.getAnimations().forEach(a => a.cancel());
      if (headlineEl) { headlineEl.getAnimations().forEach(a => a.cancel()); headlineEl.style.removeProperty('opacity'); }
      cards.forEach(c => { c.getAnimations().forEach(a => a.cancel()); c.removeAttribute('data-active'); c.style.removeProperty('opacity'); });
      geometries.forEach(g => g.dispose());
      materials.forEach(m => m.dispose());
      textures.forEach(t => t.dispose());
      renderer.dispose();
      renderer.domElement.remove();
      root.style.removeProperty('--curve-gallery-window');
      root.style.removeProperty('--curve-gallery-distance');
      root.removeAttribute('data-curve-gallery');
    };
  },

  describe(settings) {
    const { count = 500, length = 4, sections, preset = 'card' } = settings as unknown as Settings;
    const sectionsLine = sections?.length ? ` The scroll is in ${sections.length} parts (${sections.join(', ')}); a card for the part the camera is in shows, going out and the next coming in with the ${preset} entrance preset as it changes.` : '';
    return {
      heading: 'Curve gallery',
      summary: `A 3D scene: the camera flies once round a closed curve through ${count} small cards and pictures as the page scrolls through ${length} windows, the far ones faint, the ones it nears growing, while the stage holds still.${sectionsLine}`,
      led: [],
      event: 'curve-gallery',
      on: 'the page scroll',
      means: `the scroll position, over the scene (${length} windows)`,
      what: `renders a Three.js scene: a closed Catmull-Rom curve through the path (x16), ${count} planes along it (offset up to 1 unit to the side and 0.75 in depth, 0.18 to 0.4 tall, each one of the tiles), the camera 10 units above the curve looking down it (60 degrees), each plane fainter the further it is, from fully there at 10 units to gone at 36 ((1 - f)^1.6); the scroll moves the camera once round, eased, and planes within 5.5 units of its line grow up to 14 times (1 + f^3 x 13). The stage is pinned (\`position: sticky\`). It needs WebGL; the CSS and GSAP exports have no equivalent.${sectionsLine}`,
    };
  },
};

export default trigger;
