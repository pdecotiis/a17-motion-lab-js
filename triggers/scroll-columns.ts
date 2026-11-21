import type { ProjectTrigger } from '../lab/lib/project-triggers.js';

// scroll-columns: while the page scrolls through the scene, the stage holds still and its columns move, scrubbed by the scroll; when the scene ends the
// stage lets go and everything scrolls away with the page. Two ways:
// - by default every column moves up until its bottom is on the bottom of the window (the higher ones a little faster), so the section that follows comes up
//   right beneath them. The scene is 1.25 times the shortest travel, and the columns start a little under the page's speed (60%) and reach it at the end, so
//   there is no jolt when the stage lets go;
// - with `shift`, each column slides that many pixels up, or down if it is one of `down`, over `length` windows of scrolling (1 by default).
// Optionally it turns the lights on: when the scroll passes a point in the scene, a dot field's "lights" control (its .page-intro-pattern__lights element: 1 = dark,
// 0 = light) fades to light, quickly and not with the scroll, and back to dark if the page scrolls back above that point.
//   { on: 'scroll-columns', track: 'track' }      track = the data-motion name of the columns' wrappers (each moves on its own)
//   { on: 'scroll-columns', track: 'track', shift: 200, down: [2, 4] }      shift = px; down = the columns that slide down (1 is the first track in the markup)
//   { ..., length: 1.5 }                          length = how many windows of scrolling the scene takes
//   { ..., lights: { at: 0.5, duration: 'duration.300', easing: 'easing.productive-standard' } }
//                                                 at = how far through the scene (0 to 1); duration and easing: tokens or literals
// This trigger measures; the component's CSS moves. It sets `--scroll-columns-window` and `--scroll-columns-distance` on the root (the window's height and the
// scroll the scene takes, in the page's own pixels) and `--scroll-columns-travel` on each track, and `data-scroll-columns` on the root: "timeline" where the browser
// has scroll timelines (the CSS animates the tracks on the scene's view timeline, off the main thread, so they stay smooth whatever else the page is doing),
// "script" where it does not (this trigger moves them on scroll). The CSS needs the stage `position: sticky` in a scene that is the distance taller than the window.
type Lights = { at: number; duration: string; easing: string };
type Settings = { on: 'scroll-columns'; track: string; shift?: number; down?: number[]; length?: number; lights?: Lights };

const clamp = (n: number): number => Math.min(1, Math.max(0, n));
/** The scene, as a multiple of the shortest travel, when the columns move to the bottom of the window. */
const SCENE = 1.25;
/** The columns' progress through the scene (0 to 1): a line and a curve, 60% of the page's speed at first and the page's speed at the end (with SCENE 1.25). The CSS keyframes are sampled from it. */
const pace = (p: number): number => 0.75 * p + 0.25 * p * p;

/** The element the page scrolls in: the nearest ancestor that is a scroll container (the lab's page window, which is `hidden` while a page with lockScroll opens), else the page itself. */
function scrollerOf(element: HTMLElement): HTMLElement | Window {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const overflow = getComputedStyle(parent).overflowY;
    if (overflow === 'auto' || overflow === 'scroll' || overflow === 'hidden') return parent;
  }
  return window;
}

/** A duration token or literal as milliseconds, and an easing token or literal as a CSS easing. */
const msOf = (value: string, raw: Record<string, unknown>): number => parseFloat(String(value in raw ? raw[value] : value)) || 0;
function easingOf(value: string, raw: Record<string, unknown>): string {
  const v = value in raw ? raw[value] : value;
  return Array.isArray(v) ? `cubic-bezier(${v.join(', ')})` : String(v);
}

const hasTimelines = (): boolean => typeof CSS !== 'undefined' && CSS.supports('animation-timeline: view()');

const trigger: ProjectTrigger = {
  name: 'scroll-columns',

  validate(settings, { id }) {
    const { track, shift, down, length, lights } = settings as unknown as Partial<Settings>;
    if (typeof track !== 'string' || !/^[a-z][a-z0-9-]*$/.test(track)) throw new Error(`${id} scroll-columns trigger needs "track": the data-motion name of the columns' wrappers, such as 'track'`);
    if (shift !== undefined && (typeof shift !== 'number' || shift < 0)) throw new Error(`${id} scroll-columns "shift" is how many pixels each column slides, such as 200`);
    if (down !== undefined && (!Array.isArray(down) || !down.every(n => Number.isInteger(n) && n >= 1))) throw new Error(`${id} scroll-columns "down" lists the columns that slide down, counting from 1: such as [2, 4]`);
    if (length !== undefined && (typeof length !== 'number' || length <= 0)) throw new Error(`${id} scroll-columns "length" is how many windows of scrolling the scene takes, such as 1`);
    if (lights !== undefined) {
      if (typeof lights.at !== 'number' || lights.at < 0 || lights.at > 1) throw new Error(`${id} scroll-columns lights need "at": how far through the scene they turn on, from 0 to 1`);
      if (typeof lights.duration !== 'string' || typeof lights.easing !== 'string') throw new Error(`${id} scroll-columns lights need a "duration" and an "easing" (tokens or literals)`);
    }
  },

  attach(settings, ctx) {
    const { track, shift, down = [], length = 1, lights } = settings as unknown as Settings;
    const root = ctx.el;
    const tracks = [...root.querySelectorAll<HTMLElement>(`[data-motion="${track}"]`)];
    const lightsEl = lights ? root.querySelector<HTMLElement>('.page-intro-pattern__lights') : null;
    if (tracks.length === 0 || ctx.reducedMotion()) return () => {};
    const scroller = scrollerOf(root);
    const mode = hasTimelines() ? 'timeline' : 'script';
    // each column's travel (negative: up): measured to the bottom of the window, or the shift
    let travel: number[] = tracks.map(() => 0);
    // the lights: on (light) once the scroll is past the point, off (dark) above it; each change is a short fade from wherever the last one got to
    let lit = false;
    const setLights = (on: boolean): void => {
      if (!lightsEl || !lights || on === lit) return;
      lit = on;
      const from = getComputedStyle(lightsEl).opacity;
      lightsEl.getAnimations().forEach(a => a.cancel());
      lightsEl.animate([{ opacity: from }, { opacity: on ? 0 : 1 }], { duration: msOf(lights.duration, ctx.raw) / ctx.playbackRate(), easing: easingOf(lights.easing, ctx.raw), fill: 'forwards' });
    };
    // The lab cancels every animation in the component when its entrance ends, the scroll-linked ones included: turning the attribute off and on starts them again.
    const start = (): void => {
      root.removeAttribute('data-scroll-columns'); void root.offsetWidth; root.setAttribute('data-scroll-columns', mode);
      lit = false; lightsEl?.getAnimations().forEach(a => a.cancel());   // back to dark
    };

    // In the page's own pixels: the lab may show the page zoomed (fit to window, preview).
    let rest = { zoom: 1, windowTop: 0, distance: 1 };
    const measure = (): void => {
      const zoom = root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1;
      const view = scroller instanceof Window ? { h: window.innerHeight, top: 0 } : { h: scroller.clientHeight, top: scroller.getBoundingClientRect().top };
      const windowH = view.h / zoom;
      if (shift === undefined) {
        travel = tracks.map(t => windowH - t.offsetTop - t.offsetHeight);
        rest = { zoom, windowTop: view.top, distance: Math.abs(Math.max(...travel)) * SCENE };
      } else {
        travel = tracks.map((_, i) => (down.includes(i + 1) ? shift : -shift));
        rest = { zoom, windowTop: view.top, distance: windowH * length };
      }
      tracks.forEach((t, i) => t.style.setProperty('--scroll-columns-travel', `${travel[i]}px`));
      root.style.setProperty('--scroll-columns-window', `${windowH}px`);
      root.style.setProperty('--scroll-columns-distance', `${rest.distance}px`);
      update();
    };
    const update = (): void => {
      const p = clamp(-(root.getBoundingClientRect().top - rest.windowTop) / rest.zoom / rest.distance);
      if (lights) setLights(p >= lights.at);
      if (mode === 'script') tracks.forEach((t, i) => { t.style.transform = `translateY(${travel[i]! * pace(p)}px)`; });
    };
    let frame = 0;
    const onScroll = (): void => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); }); };
    if (mode === 'script' || lights) scroller.addEventListener('scroll', onScroll, { passive: true });
    // measure again whenever the page window or the page changes size (the lab's preview mode, fit to window, the panel being dragged), not only the browser window
    let pending = 0;
    const remeasure = (): void => { if (!pending) pending = requestAnimationFrame(() => { pending = 0; measure(); }); };
    const resized = new ResizeObserver(remeasure);
    resized.observe(root);
    if (!(scroller instanceof Window)) resized.observe(scroller);
    window.addEventListener('resize', remeasure);
    const stopReset = ctx.onReset(start);
    // and whenever anything else cancels one of the columns' scroll-linked animations (the next frame, once, however many were cancelled together)
    let restarting = 0;
    const onCancel = (e: AnimationEvent): void => {
      if (mode !== 'timeline' || !tracks.includes(e.target as HTMLElement) || restarting) return;
      restarting = requestAnimationFrame(() => { restarting = 0; root.removeAttribute('data-scroll-columns'); void root.offsetWidth; root.setAttribute('data-scroll-columns', mode); });
    };
    root.addEventListener('animationcancel', onCancel);
    start();
    measure();
    return () => {
      stopReset();
      root.removeEventListener('animationcancel', onCancel);
      cancelAnimationFrame(restarting);
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', remeasure);
      resized.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(pending);
      tracks.forEach(t => { t.style.removeProperty('transform'); t.style.removeProperty('--scroll-columns-travel'); });
      lightsEl?.getAnimations().forEach(a => a.cancel());
      root.style.removeProperty('--scroll-columns-window');
      root.style.removeProperty('--scroll-columns-distance');
      root.removeAttribute('data-scroll-columns');
    };
  },

  describe(settings) {
    const { track, shift, down = [], length = 1, lights } = settings as unknown as Settings;
    if (shift === undefined) {
      const lights0 = lights ? ` When the scroll is ${Math.round(lights.at * 100)}% through the scene the dot field goes from dark to light (${lights.duration}, ${lights.easing}), and back if it scrolls above that point.` : '';
      return {
        heading: 'Scroll columns',
        summary: `As the page scrolls, the stage holds still while the columns (${track}) move up, the higher ones a little faster, until all their bottoms are on the bottom of the window; then everything scrolls away together.${lights0}`,
        led: [],
        event: 'scroll-columns',
        on: 'the page scroll',
        means: 'the scroll position, over the scene (1.25 times the shortest travel)',
        what: `moves each \`data-motion="${track}"\` up (translateY) until its bottom is on the bottom of the window, scrubbed by the scroll along one curve (0.75p + 0.25p²: 60% of the page's speed at first, the page's speed at the end), while the stage is pinned (\`position: sticky\`). On a scroll timeline (\`animation-timeline: view()\`) where the browser has one, else by a scroll listener.${lights0}`,
      };
    }
    const ups = down.length ? `the others up and columns ${down.join(' and ')} down` : 'all of them up';
    const lightsLine = lights ? ` When the scroll is ${Math.round(lights.at * 100)}% through the scene the dot field goes from dark to light (${lights.duration}, ${lights.easing}), and back if it scrolls above that point.` : '';
    return {
      heading: 'Scroll columns',
      summary: `As the page scrolls, the stage holds still for ${length} window${length === 1 ? '' : 's'} of scrolling while the columns (${track}) slide ${shift}px against each other: ${ups}. Then everything scrolls away together.${lightsLine}`,
      led: [],
      event: 'scroll-columns',
      on: 'the page scroll',
      means: `the scroll position, over the scene (${length} window${length === 1 ? '' : 's'})`,
      what: `slides each \`data-motion="${track}"\` ${shift}px (translateY): ${ups}, scrubbed by the scroll with no easing, while the stage is pinned (\`position: sticky\`) for the scene's length. On a scroll timeline (\`animation-timeline: view()\`) where the browser has one, else by a scroll listener.${lightsLine}`,
    };
  },

  exportCode() {
    return [
      '// scroll-columns: the stage is pinned (position: sticky) in a scene taller than the window; the columns slide against each other as the page scrolls through it',
      '// (with scroll timelines, prefer the CSS: animation-timeline: view() on the scene, the tracks animating to var(--scroll-columns-travel))',
      'const tracks = [...el.querySelectorAll(\'[data-motion="\' + t.track + \'"]\')];',
      'const down = t.down || [], length = t.length ?? 1;',
      'const clamp = n => Math.min(1, Math.max(0, n));',
      'let travel, distance;',
      'const measure = () => {',
      '  tracks.forEach(track => { track.style.transform = ""; });',
      '  if (t.shift === undefined) {   // up until each bottom is on the bottom of the window',
      '    travel = tracks.map(track => innerHeight - track.offsetTop - track.offsetHeight);',
      '    distance = Math.abs(Math.max(...travel)) * 1.25;',
      '  } else {   // a slide of t.shift px, up or (down) down',
      '    travel = tracks.map((track, i) => down.includes(i + 1) ? t.shift : -t.shift);',
      '    distance = innerHeight * length;',
      '  }',
      '  el.style.setProperty("--scroll-columns-window", innerHeight + "px");',
      '  el.style.setProperty("--scroll-columns-distance", distance + "px");',
      '};',
      'const update = () => {',
      '  const p = clamp(-el.getBoundingClientRect().top / distance);',
      '  const pace = 0.75 * p + 0.25 * p * p;   // 60% of the page\'s speed at first, the page\'s speed at the end',
      '  tracks.forEach((track, i) => { track.style.transform = "translateY(" + travel[i] * pace + "px)"; });',
      '};',
      'if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {',
      '  el.setAttribute("data-scroll-columns", "script");',
      '  measure();',
      '  update();',
      '  window.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });',
      '  window.addEventListener("resize", () => { measure(); update(); });',
      '}',
    ];
  },
};

export default trigger;
