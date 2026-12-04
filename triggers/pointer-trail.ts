import type { ProjectTrigger } from '../lab/lib/project-triggers.js';
import { PRESETS } from '../lab/lib/entrance-presets.js';

// pointer-trail: as the pointer moves over the component, tiles appear along its path and fade (Codrops' Motion Trail Animations, demo 2 "Innerscape").
// A new tile every `spacing` px of travel (at most 4 a frame), placed on the line from the last one towards the pointer, the tiles taken from the pool in turn,
// each on top of the one before. Each tile grows from nothing (scale 0 to 1) as it travels to its place from a little behind (how far the pointer is ahead of
// a point that follows it, closing `lag` of the gap a frame), while what is inside it zooms from 2.8x to 1x and from 250% to 100% brightness (all 400ms,
// ease out); 450ms in it shrinks to 20% (`outScale`) and fades out (400ms, a stronger ease out). With `timing` (an entrance preset, such as 'card') the tile
// grows in and its picture zooms on the preset's move (duration and easing), and it shrinks on the move and fades on the fade. Under reduced motion a tile only fades in where it lands, then out.
// With `feature`, every `every`th tile is instead the next of the feature tiles, in order (the section cards: Machine Learning, then Trading, then Technology,
// then round again), played the same way but held at full size longer (FEATURE_OUT_AT_MS) before it goes, so it is read.
//   { on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, feature: 'feature', every: 10 }
//        tile = the data-motion name of the pool's tiles (each with its zooming content as its first child); spacing = px; lag = 0 to 1;
//        feature = the data-motion name of the feature tiles (built as the tiles are); every = how many tiles to a feature (2 or more)
// With `bloom`, a section card does more than hold (the language of the morph bento, card-routing-morph v2: cells open from the gap beside another, along one
// axis, 8px apart, 560ms expressive-standard, their pictures settling from 106%; never under reduced motion):
//   'open'     it lands, then opens into a small bento: it shortens to the top half of its column while its section's pattern opens from the gap below it and its
//              big picture from the gap beside it (the side with room), holds, then closes back into the card, which goes as a tile does;
//   'assemble' it lands and the trail's last two tiles stop, then move into the bento beside it (the big picture and the pattern), hold, and all three go;
//   'dock'     it lands, then moves to the bento along the bottom of the window, a column each in order: the columns already there narrow to make room (the new
//              one opens from the gap at the right) and its picture opens from the gap under it; once every section card is docked the trail stops.
//   'bento'    the features are the six pieces of a bento laid out as the homepage bento of page version v15 (three columns, 8px apart, as big as fits up
//              to 1072 x 712, under `below`, the headline, in the middle across), coming out of the trail column by column: Machine Learning's card and the
//              picture under it (the first of `picture`), the picture over Trading and Trading's card, Technology's card and the picture under it. Each
//              rises into its place as a jumping tile does, then falls from there in an arc into its cell, turning straight and taking the cell's size, and lands with a small
//              squash (a card then shows its arrow, a picture settles from 106%); with `every: 2` one sweep of the pointer brings the whole bento. Once all
//              six are in, the trail stops.
// With `shuffle: true` (with `scroll`) the scroll bento changes on each load: its three cards' colours (PALETTE), its patterns (the trail's accent patterns), its
// photos (the component's large photos) and which of the Technology slide's right-hand places is the white card, which is always white. The colours follow the
// Figma themes (THEMES): the peeking cards and the first slide's pattern are theme 1's four colours, Trading's slide (its card and two patterns) theme 2's,
// Technology's card theme 3's; a card never changes colour, so Trading's and Technology's take colours their two themes share; nothing sits next to its own
// colour in a move (ACCENT_HUE gives each pattern's colour).
// With `panel: true` a white panel peeks in from the bottom once the opening's headline and logo are in (the Figma storyboard, home 24622:47635 on): its top
// PANEL.peek above the window's bottom, PANEL.margin from the sides, its top corners rounded and its bottom ones square; as the page scrolls it rises with it while
// its margins and corners go in a straight line with the scroll, so it fills the window's width and height together, and the headline and logo lift and fade. Then the page goes back to the top under it and, with `holdPage: true`, the page's other sections, held until now
// by the lab, are let in (`lab:release-page`): they open as they would have with the page; the panel fades to the dot field gone light, their background.
// The trail covers the page's whole width (its slot is held to the window: the component's CSS) and is done once the page is let in.
// With `full: true` (with `scroll`) the bento fills the window from the start, already pinned, laid out as the v15 homepage bento (32px from the edges, 8px
// apart): Machine Learning's card over a tall photo, a tall photo over Trading's card, Technology's card over a tall photo (a card a third of the column); the
// first slide forms as the page scrolls (SCROLL.fullPush): Machine Learning's card grows down to the whole height, its photo closing into the gap, while the
// pattern opens and pushes the other two columns off the right edge; then the others as before.
// With `holdPage: true` too, the scroll scene is the page's opening, over its other sections (held, hidden, by the lab; the trail goes in the page's background
// slot): once the white card fills the window the page goes back to the top under it, the sections are let in (`lab:release-page`) and open as they would have
// with the page, and the card fades into the dot field gone light, as the panel does (homepage page version v19). `trail: false`: no trail (the pointer leaves none);
// `releaseFrom` (with `holdPage`): the moment of the page's own opening that the hand-over stands for (homepage v16's sections come in together at 1020ms), so
// the sections come in at once from there. `scramble: false`: the headline's lines, marked to scramble in the markup, come in with their real letters. `accentEnd: true` (with `scroll`): the last card (the white card) is an accent pattern of Technology's theme (drawn live), which keeps its pattern as it grows to
// fill the window; once it fills it, it fades out into what follows (the homepage, with `holdPage`). `cardZoom: true` (with `scroll`): in the slides (once the
// page has scrolled), a click on a focus area's card zooms it to fill the window less its margins (32px all round), holds a beat (HOLD.card), then snaps to the
// whole window, its corners square, as it turns to the white page with its dot pattern (the page's transition from a card, shown); the page then holds there (a replay starts it again). `cardScroll: true`
// (with `scroll`): before the page has scrolled, a click on one of the peeking cards glides the page to that card's slide, so the cards move into the bento
// as the scroll does it. `headline: false`: no headline (the component's CSS hides it). `cardTitles: true`: the bento's first cards are the homepage bento's cards, their title at heading 6 (22px) with the arrow at the bottom (the slides' titles stay large).
// With `introSweep: true` the trail draws a circle by itself as the page opens, just before the headline (INTRO_SWEEP), and again on a replay.
// With `shapes: true` the tiles mix portrait (3:4), landscape (4:3) and square shapes, in turn (SHAPES), each about the same area.
// With `motion: 'jump'` the tiles move as the "jump" of the reference's second demo instead of growing in: each rises into its place from a little below,
// uncovered from its bottom edge up (a mask, clip-path) and scaling up a little (92% to 100%), tilted a few degrees, slowing to a stop; then, with no pause,
// falls off the bottom of the window, faster and faster, turning as it goes (JUMP).
//   'peek'     two sweeps build a bento along the bottom of the window. In the first sweep the three section cards (`feature`) come out of the trail in turn
//              and jump down into a row along the bottom (PEEK: full width, 32px from the sides, 8px apart, only their tops showing, the rest below the
//              window); in a later sweep (a sweep ends when the pointer rests SWEEP_PAUSE_MS) the three pictures (`picture`) come out and drop, in front of
//              the cards, into the gap under each, then open downward from it (the morph bento's 560ms expressive-standard, settling from 106%): the bento,
//              below the window, each card above its picture. The component grows by the bento's height so the page can be scrolled to it. The trail goes on.
//              Every card that comes after the row (the trail's tiles and the pictures) goes in front of it, so it is seen.

//   picture / pattern = the data-motion names of each section's big picture and pattern, one per feature, in the same order (default feature-picture, feature-pattern)
// With `scroll: true` a page layer comes up over the dark as the page scrolls, scrubbed by the scroll (the Figma storyboard, home 24575:20719 on). The layer (the
// component's .homepage-trail__panel: one window, pinned, its cells `data-slab` placed and sized here every frame) starts as the three section cards peeking along the
// bottom (full width, 32px from the sides, 8px apart, their tops SCROLL.peek above the window's bottom). They rise with the page while the green pattern opens
// out of the gap between Machine Learning and Trading, growing sideways (STORY: the frames' widths at 1440, between them in a straight line), Machine Learning
// widens from the start, in a straight line to its slide's width (SLIDE_ML), and Trading and Technology share what is left, narrowing towards the right edge; the cells are pinned 32px from the top, filling the window but for 32px all round; the pattern goes on until
// Trading and Technology have gone off the right edge, while Machine Learning's card takes its large title and text; then the photo opens down from the top of
// the pattern's column, pushing it to the lower half. Then, after SCROLL.rest, Trading's slide comes, sideways (SCROLL.move): at the left the chartreuse pattern
// over the hands and the plum pattern (side by side, half each) opens from the gap at Machine Learning's right (the middle) and pushes it to the left edge until it has gone, at the right Trading opens from the middle
// gap and pushes the photo and the green pattern off the right edge; and Technology's: at the left Technology opens from the gap between the chartreuse pattern
// and the hands, pushing them up and down until they have gone, at the right the photo over the indigo pattern opens from the middle gap and pushes Trading off
// the right edge; its lower half is the laptop and a white card (the page's colour and dots) side by side (SPLIT). At the end the white card grows to fill the
// whole window, edge to edge (SCROLL.grow), the dot field goes light behind it and it fades into the field (SCROLL.fade, the field's .page-intro-pattern__lights
// scrubbed): the page, white with its pattern, the way into the homepage design. A cell is its visible part plus a gutter of up to 8px, so the gaps close as a cell goes; pictures stay their open size, the cells windows over them. The dot field
// holds to the window (sticky) and so does the headline, which drifts up at SCROLL.drift of the page's speed and dims as the cells come; the mark scrolls with the
// page and fades with the headline. The headline is held by the stylesheet (sticky); the trail sets --trail-lift and --trail-dim on the component for its drift and fade. The cards' text goes as soon as they
// start to move (SCROLL.textOut) and Machine Learning's large title and text come in once its card has arrived (SCROLL.textIn). The pointer leaves
// no trail once the page has scrolled down (more than SCROLL.off px), and does again back at the top.
// What it needs of the component's CSS: the tiles absolutely positioned at the top left of their box (the trail, which may be wider than the component: as wide as
// the window, so it reaches both edges of a wide one; the pointer is followed anywhere over it), hidden (opacity 0), clipping their content.
type Bloom = 'open' | 'assemble' | 'dock' | 'bento' | 'peek';
type Settings = { on: 'pointer-trail'; tile: string; spacing?: number; lag?: number; feature?: string; every?: number; bloom?: Bloom; picture?: string; pattern?: string; motion?: 'scale' | 'jump'; below?: string; scroll?: boolean; shapes?: boolean; introSweep?: boolean; outScale?: number; timing?: string; shuffle?: boolean; panel?: boolean; holdPage?: boolean; trail?: boolean; headline?: boolean; full?: boolean; cardTitles?: boolean; accentEnd?: boolean; scramble?: boolean; releaseFrom?: string; cardZoom?: boolean; cardScroll?: boolean };
type Rect = { x: number; y: number; w: number; h: number };
type Point = { x: number; y: number };

const IN_MS = 400, OUT_AT_MS = 450, OUT_MS = 400, FEATURE_OUT_AT_MS = 1400;
const EASE_OUT = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)';         // GSAP power1.out
const EASE_OUT_STRONG = 'cubic-bezier(0.215, 0.61, 0.355, 1)';   // GSAP power2.out
const MAX_PER_FRAME = 4;
const GAP = 8, PAUSE_MS = 150, HOLD_MS = 1200, CELL_FADE_MS = 220, EDGE = 16, DOCK_MARGIN = 24, ON_TOP = 100000;
const BLOOMS: Bloom[] = ['open', 'assemble', 'dock', 'bento', 'peek'];
// 'peek': the bento along the bottom of the window (Figma 24575:20719): three columns 32px from the sides and 8px apart, the cards' tops `show` px above the
// window's bottom; a card as tall as the v15 bento's cards are for their width, a picture two cards and a gap tall. A sweep ends when the pointer rests SWEEP_PAUSE_MS.
const PEEK = { margin: 32, show: 148, cardRatio: 0.66 };
const SWEEP_PAUSE_MS = 500;
// `introSweep`: as the page opens the trail draws a circle by itself, `at` ms in (just before the headline), over `duration` ms, round the middle of the window
// at `radius` of its smaller side, starting at the top and going clockwise; a replay draws it again (a reset that comes `replay` ms or more after the last one)
// `shuffle`: the colours the scroll bento's three cards are drawn from on each load (the themes' colours), with the text that reads on each
const PALETTE: { hue: string; bg: string; text: string }[] = [
  { hue: 'coral', bg: '#f57853', text: '#141414' }, { hue: 'periwinkle', bg: '#8c97f1', text: '#141414' }, { hue: 'green', bg: '#2e7560', text: '#f5f4f2' },
  { hue: 'chartreuse', bg: '#d6de65', text: '#141414' }, { hue: 'sage', bg: '#92c482', text: '#141414' }, { hue: 'plum', bg: '#5d386b', text: '#f5f4f2' },
  { hue: 'indigo', bg: '#544ba3', text: '#f5f4f2' }, { hue: 'orchid', bg: '#cb7ed7', text: '#141414' },
];
// the colour each accent pattern reads as (homepage-trail's assets/accent-N), so the bento never shows two of one colour
const ACCENT_HUE: Record<string, string> = { 1: 'indigo', 2: 'coral', 3: 'periwinkle', 4: 'green', 5: 'coral', 6: 'chartreuse', 7: 'plum', 8: 'sage' };
// the Figma file's three themes (its theme collection, modes 1 to 3): the peeking cards and Machine Learning's slide take theme 1, Trading's slide theme 2,
// Technology's theme 3
const THEMES: string[][] = [['coral', 'chartreuse', 'green', 'periwinkle'], ['periwinkle', 'chartreuse', 'plum', 'sage'], ['sage', 'chartreuse', 'indigo', 'plum']];
const colourOf = (hue: string): { hue: string; bg: string; text: string } => PALETTE.find(c => c.hue === hue)!;
// the photos that are one shot cropped differently, by file name: shotOf gives a photo's shot
const SAME_SHOT: Record<string, string> = { 'bento-photo-3': 'feature-photo-1', 'scroll-photo-2': 'feature-photo-2' };
const shotOf = (src: string): string => { const name = /([\w-]+)\.\w+(?:\?.*)?$/.exec(src)?.[1] ?? src; return SAME_SHOT[name] ?? name; };
const shuffled = <T,>(list: T[]): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
// `panel`: hidden at first, the white panel peeks in from below the window `peekAt` ms in (once the headline and the logo are in), rising `peek` px over
// `peekMs` (easing out); `margin` px from the sides, its top corners rounded (`radius`), its bottom ones square. As the page scrolls it rises with it, `margin`
// from the sides, and over the last `land` px stops `margin` from every edge (see arrive); the headline and logo move up `lift` px at most as they fade, gone
// after `dim` px; once full the panel lets the page in, then fades (`fade` ms) to the dot field gone light
const PANEL = { peek: 112, peekAt: 2900, peekMs: 560, margin: 32, radius: 24, lift: 16, dim: 190, fade: 600, replay: 4000, settle: 2000, land: 160 };
// settle: ms the page is held at the top once it is let in (no scrolling), while the homepage comes in
// how long a card holds before what follows: a clicked card (`cardZoom`) or the last card (`over`) framed by its margins before it fills the window; the white panel (`panel`) the same
const HOLD = { card: 250, panel: 500 };   // (card: a clicked card at the window less its margins; panel: v20's white panel at the same)
const INTRO_SWEEP = { at: 1200, duration: 650, radius: 0.3, replay: 4000 };
// `shapes`: each tile takes one of these in turn (a tile's shape, as a multiple of its height in the stylesheet: about the same area each), so the trail mixes them
const SHAPES = [{ w: 0.75, h: 1 }, { w: 1.15, h: 0.86 }, { w: 0.87, h: 0.87 }, { w: 0.75, h: 1 }, { w: 0.87, h: 0.87 }, { w: 1.15, h: 0.86 }];   // portrait (3:4), landscape (4:3), square
// `scroll`: the layer's top starts `peek` px above the window's bottom and is pinned `inset` px from the top; the headline drifts at `drift` of the page's speed and
// is gone by `dim` of the way up; the layer splits `split` windows of scrolling after it is pinned, and the scene holds `hold` windows after it is pinned
const SCROLL = { fullPush: 0.8, peek: 148, inset: 32, drift: 0.08, dim: 0.37, off: 8, card: 303, push: 0.33, photo: 0.33, rest: 0.3, move: 0.7, grow: 0.6, fade: 0.4, hold: 0.5, textOut: 80, textIn: 120 };
// grow: windows over which the last photo grows to fill the window; fade: windows over which it fades out to the page's background
// rest: windows each slide holds before the next move; move: windows each move from one slide to the next takes
// textOut: px of scrolling over which the cards' text goes as they start to move; textIn: px over which Machine Learning's comes in once its card has arrived
// off: px of scrolling after which the trail stops; card: a peeking card's height; push: windows of scrolling after the cells are pinned until Trading and
// Technology have gone; photo: windows more for the photo to open; hold: windows the slide holds after
// The storyboard's widths at 1440 (Machine Learning, the pattern, Trading, Technology), and where each frame is: `at` is a share of the scroll until the cells are
// pinned (the frames' tops: 752, 451, 226, 33), then 1 + windows of scrolling after it
const SLIDE_ML = 680, SLIDE_RIGHT = 688;   // a slide's left and right halves, at 1440
const SPLIT = 336 / 680;   // Technology's slide: the laptop's share of the lower row (the laptop 336, the indigo pattern 344, 8px between, at 1440)
const STORY: { at: number; w: [number, number, number, number] }[] = [
  { at: 0, w: [453, 0, 453, 453] },
  { at: 301 / 719, w: [453, 20, 440, 440] },
  { at: 526 / 719, w: [496, 496, 180, 180] },
  { at: 1, w: [504, 688, 80, 80] },
];
// The jump, as the reference's: one movement, a rise then a fall, the way a thing thrown up moves. The tile rises from below its place (`lift` of its height)
// as the mask uncovers it from the bottom up and it scales up a little (`from`), slowing to a stop at its place (power3.out); with no pause it falls from
// there, faster and faster (quad in, as gravity), turning, out of the bottom of the window. The two curves meet at no speed, so the top reads as the jump.
const JUMP = { rise: 420, total: 1500, lift: 0.45, tilt: 6, turn: 16, from: 0.92 };
const EASE_RISE = 'cubic-bezier(0.165, 0.84, 0.44, 1)';   // power3.out: quick, then settling to a stop
const EASE_FALL = 'cubic-bezier(0.11, 0, 0.5, 0)';        // quad in: from a stop, faster and faster
const BENTO = { w: 1072, h: 712, flight: 700, squash: 180, arc: 80 };
const BELOW_GAP = 40;   // between the element the bento sits under (the headline) and the bento
const T2 = (x: number, y: number, rot: number, sx = 1, sy = 1): string => `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${sx}, ${sy})`;
const msOf = (value: string, raw: Record<string, unknown>): number => parseFloat(String(value in raw ? raw[value] : value)) || 0;
function easingOf(value: string, raw: Record<string, unknown>): string {
  const v = value in raw ? raw[value] : value;
  return Array.isArray(v) ? `cubic-bezier(${v.join(', ')})` : String(v);
}
/** The element the page scrolls in: the nearest ancestor that is a scroll container (the lab's page window), else the page itself. */
function scrollerOf(element: HTMLElement): HTMLElement | Window {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const overflow = getComputedStyle(parent).overflowY;
    if (overflow === 'auto' || overflow === 'scroll' || overflow === 'hidden') return parent;
  }
  return window;
}
const T = (x: number, y: number, s = 1): string => `translate(${x}px, ${y}px) scale(${s})`;
const px = (n: number): string => `${n}px`;

const trigger: ProjectTrigger = {
  name: 'pointer-trail',

  validate(settings, { id }) {
    const { tile, spacing, lag } = settings as unknown as Partial<Settings>;
    if (typeof tile !== 'string' || !/^[a-z][a-z0-9-]*$/.test(tile)) throw new Error(`${id} pointer-trail trigger needs "tile": the data-motion name of the trail's tiles, such as 'tile'`);
    if (spacing !== undefined && (typeof spacing !== 'number' || spacing <= 0)) throw new Error(`${id} pointer-trail "spacing" is the pointer's travel between tiles in px, such as 80`);
    if (lag !== undefined && (typeof lag !== 'number' || lag <= 0 || lag > 1)) throw new Error(`${id} pointer-trail "lag" is the share of the gap a follower closes a frame, from 0 to 1, such as 0.1`);
    const { feature, every } = settings as unknown as Partial<Settings>;
    if (feature !== undefined && (typeof feature !== 'string' || !/^[a-z][a-z0-9-]*$/.test(feature))) throw new Error(`${id} pointer-trail "feature" is the data-motion name of the feature tiles, such as 'feature'`);
    if (every !== undefined && (!Number.isInteger(every) || every < 2)) throw new Error(`${id} pointer-trail "every" is how many tiles to one feature, a whole number of 2 or more, such as 10`);
    const { bloom, picture, pattern } = settings as unknown as Partial<Settings>;
    if (bloom !== undefined && (!BLOOMS.includes(bloom) || feature === undefined)) throw new Error(`${id} pointer-trail "bloom" is ${BLOOMS.join(', ')}, and needs "feature"`);
    const { motion, below, scroll, shapes, introSweep } = settings as unknown as Partial<Settings>;
    const { outScale, timing, shuffle, panel, holdPage } = settings as unknown as Partial<Settings>;
    const { trail, headline, full, cardTitles, accentEnd, scramble, cardZoom, cardScroll } = settings as unknown as Partial<Settings>;
    for (const [name, value] of [['trail', trail], ['headline', headline], ['full', full], ['cardTitles', cardTitles], ['accentEnd', accentEnd], ['scramble', scramble], ['cardZoom', cardZoom], ['cardScroll', cardScroll]] as const) {
      if (value !== undefined && typeof value !== 'boolean') throw new Error(`${id} pointer-trail "${name}" is true or false`);
    }
    if (panel !== undefined && typeof panel !== 'boolean') throw new Error(`${id} pointer-trail "panel" is true (a white panel comes up over the dark as the page scrolls and fills the window) or false`);
    if (holdPage !== undefined && typeof holdPage !== 'boolean') throw new Error(`${id} pointer-trail "holdPage" is true (the page's other sections wait for the panel to fill the window) or false`);
    if (shuffle !== undefined && typeof shuffle !== 'boolean') throw new Error(`${id} pointer-trail "shuffle" is true (the scroll bento's colours, patterns, photos and the white card's place change on each load) or false`);
    const { releaseFrom } = settings as unknown as Partial<Settings>;
    if (releaseFrom !== undefined && typeof releaseFrom !== 'string') throw new Error(`${id} pointer-trail "releaseFrom" is a duration token or a time ("1020ms"): the moment of the page's own opening that the hand-over stands for`);
    if (timing !== undefined && (typeof timing !== 'string' || !(timing in PRESETS))) throw new Error(`${id} pointer-trail "timing" is an entrance preset whose move and fade the tiles take (${Object.keys(PRESETS).join(', ')})`);
    if (outScale !== undefined && (typeof outScale !== 'number' || outScale <= 0 || outScale > 1)) throw new Error(`${id} pointer-trail "outScale" is the scale a tile shrinks to as it goes, above 0 and up to 1, such as 0.6 (0.2 by default)`);
    if (introSweep !== undefined && typeof introSweep !== 'boolean') throw new Error(`${id} pointer-trail "introSweep" is true (the trail draws a circle by itself as the page opens) or false`);
    if (shapes !== undefined && typeof shapes !== 'boolean') throw new Error(`${id} pointer-trail "shapes" is true (the tiles mix portrait, landscape and square) or false`);
    if (scroll !== undefined && typeof scroll !== 'boolean') throw new Error(`${id} pointer-trail "scroll" is true (the page comes in from the bottom as it scrolls) or false`);
    if (motion !== undefined && motion !== 'scale' && motion !== 'jump') throw new Error(`${id} pointer-trail "motion" is 'scale' (the tiles grow in) or 'jump' (they rise into place and fall)`);
    for (const [name, value] of [['picture', picture], ['pattern', pattern], ['below', below]] as const) {
      if (value !== undefined && (typeof value !== 'string' || !/^[a-z][a-z0-9-]*$/.test(value))) throw new Error(`${id} pointer-trail "${name}" is a data-motion name`);
    }
  },

  attach(settings, ctx) {
    const { tile, spacing = 80, lag = 0.1, feature, every = 10, bloom, picture = 'feature-picture', pattern = 'feature-pattern', motion = 'scale', below: belowName, scroll = false, shapes = false, introSweep = false, outScale = 0.2, timing, shuffle = false, panel = false, holdPage = false, trail: trailOn = true, headline: headlineOn = true, full = false, cardTitles = false, accentEnd = false, scramble: scrambleOn = true, releaseFrom, cardZoom = false, cardScroll = false } = settings as unknown as Settings;
    // `timing`: the entrance preset whose move and fade the tiles use
    const timingPreset = timing ? PRESETS[timing] : undefined;
    const presetTiming = timingPreset ? {
      move: { ms: msOf(timingPreset.move.duration, ctx.raw) || 300, easing: easingOf(timingPreset.move.easing, ctx.raw) },
      fade: timingPreset.fade ? { ms: msOf(timingPreset.fade.duration, ctx.raw) || 300, easing: easingOf(timingPreset.fade.easing, ctx.raw) } : { ms: msOf(timingPreset.move.duration, ctx.raw) || 300, easing: easingOf(timingPreset.move.easing, ctx.raw) },
    } : null;
    const root = ctx.el;
    root.setAttribute('data-trail-motion', motion);
    if (!headlineOn) root.setAttribute('data-trail-no-headline', '');
    if (cardTitles) root.setAttribute('data-trail-card-titles', '');
    if (scroll && full) root.setAttribute('data-trail-full', '');
    if (scroll && accentEnd) root.setAttribute('data-trail-accent-end', '');
    if (scroll && cardZoom) root.setAttribute('data-trail-card-zoom', '');
    if (scroll && cardScroll) root.setAttribute('data-trail-card-scroll', '');
    // `scramble: false`: the headline's lines move (line by line) without their letters scrambling (the markup marks them for it)
    const unscrambled = scrambleOn ? [] : [...root.querySelectorAll<HTMLElement>('.homepage-trail__headline [data-scramble]')];
    unscrambled.forEach(el => el.removeAttribute('data-scramble'));
    if (bloom) root.setAttribute('data-trail-bloom', bloom);
    if (scroll) root.setAttribute('data-trail-scroll', '');
    // `scroll` with `holdPage`: the trail is the page's opening over its other sections (held, hidden, by the lab): its slot is held to the top of the page window,
    // covering the page's whole width, and the scroll is the page's own, made long enough for the scene (the grid's min-height) until the white card hands over
    const over = scroll && holdPage && !!root.closest('.lab-page-grid');   // (on a page only: alone, in the component view, the scene keeps its own length)
    // (found when needed: the lab may attach the trail before its section is on the page, and a replay may build the page again)
    let gridCache: HTMLElement | null = null;
    const gridEl = (): HTMLElement | null => over ? (gridCache?.isConnected && gridCache.contains(root) ? gridCache : (gridCache = root.closest<HTMLElement>('.lab-page-grid'))) : null;
    let sceneLength = 0;   // `over`: how far the page must scroll for the white card to fill the window
    const holdLength = (): void => { const grid = gridEl(); if (grid && !released && sceneLength && grid.style.minHeight !== px(sceneLength)) grid.style.minHeight = px(sceneLength); };
    const fitGrid = (): void => {
      const wrap = root.parentElement, grid = gridEl();
      if (!grid || !wrap) return;
      const zoom = root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1;
      root.style.setProperty('--trail-left', px((grid.getBoundingClientRect().left - wrap.getBoundingClientRect().left) / zoom));
      root.style.setProperty('--trail-width', px(grid.offsetWidth));
    };
    if (over) { root.setAttribute('data-trail-over', ''); fitGrid(); }
    // `releaseFrom`: the moment of the page's own opening that the hand-over stands for, sent with `lab:release-page` (the lab starts the sections from there)
    const releaseDetail = releaseFrom ? { from: msOf(releaseFrom, ctx.raw) } : {};
    // the window's height (the stylesheet's --window: the page window's, whatever the component's own height is), measured again whenever it changes (the lab
    // going to preview mode, the browser resized): everything the scroll scenes place is worked out from it
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;top:0;left:0;width:0;height:var(--window);visibility:hidden;pointer-events:none';
    root.appendChild(probe);
    const windowH = (): number => probe.offsetHeight || root.offsetHeight;
    let viewH = windowH();
    // `scroll`: where each part of the scene starts and ends, in px of scrolling (measureScene)
    let pinAt = 0, pushEnd = 0, photoEnd = 0, bStart = 0, bEnd = 0, cStart = 0, cEnd = 0, dStart = 0, dEnd = 0, eEnd = 0;
    let relayout = (): void => {};   // places everything again after the window's height has changed (set once the scenes are built)
    const below = belowName ? root.querySelector<HTMLElement>(`[data-motion="${belowName}"]`) : null;
    let generation = 0;   // bumped on a reset, so a landing that was waiting does nothing
    const tiles = [...root.querySelectorAll<HTMLElement>(`[data-motion="${tile}"]`)];
    const features = feature ? [...root.querySelectorAll<HTMLElement>(`[data-motion="${feature}"]`)] : [];
    if (tiles.length === 0) return () => {};
    let played = 0, featured = 0;
    const pictures = [...root.querySelectorAll<HTMLElement>(`[data-motion="${picture}"]`)];
    const patterns = [...root.querySelectorAll<HTMLElement>(`[data-motion="${pattern}"]`)];
    const morph = { ms: msOf('duration.560', ctx.raw) || 560, easing: easingOf('easing.expressive-standard', ctx.raw) };
    const busy = new Map<HTMLElement, number>();   // an element in a bloom, and when it is free again
    const isBusy = (el: HTMLElement): boolean => (busy.get(el) ?? 0) > performance.now();
    let recent: HTMLElement[] = [];                 // the last tiles shown, newest last
    let docked: { card: HTMLElement; picture: HTMLElement }[] = [];
    let complete = false;                           // every section card docked: the trail has given way to the bento
    let pointer: Point | null = null, trailing: Point = { x: 0, y: 0 }, last: Point = { x: 0, y: 0 };
    let count = 0, z = 1, frame = 0, previous = 0;
    let scrolledAway = false;
    let released = false;   // `panel`: the panel has filled the window and let the page in: the trail is done
    let sweeping = false;   // `introSweep`: the opening's circle is being drawn
    let tileH = 0;   // `shapes`: a tile's height in the stylesheet, the base of every shape   // `scroll`: the page has scrolled down, so the pointer leaves no trail

    // the tiles' box (the trail): as wide as the window when the window is wider than the component, so the trail reaches both edges; every place is in its pixels
    const space = (tiles[0]!.parentElement as HTMLElement | null) ?? root;
    // the pointer in the trail's own pixels (the lab may show the page zoomed), or null when it is outside the trail
    const local = (e: PointerEvent): Point | null => {
      const r = space.getBoundingClientRect(), zoom = r.width / (space.offsetWidth || 1) || 1;
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return null;
      return { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom };
    };
    // listened for on the whole page, as the trail is wider than the component (it lets the pointer through to what is under it)
    const onMove = (e: PointerEvent): void => {
      const p = local(e);
      if (sweeping) return;   // the opening's circle is drawing: the pointer waits
      if (!p || !trailOn || scrolledAway || released || ctx.isLocked()) { pointer = null; return; }   // no trail while the version's entrance plays, nor (`scroll`) once the page has scrolled down
      const now = performance.now();
      if (now - lastMove > SWEEP_PAUSE_MS) sweep++;   // a new sweep after the pointer has rested
      lastMove = now;
      if (!pointer) { trailing = { ...p }; last = { ...p }; }
      pointer = p;
      if (!frame) { previous = performance.now(); frame = requestAnimationFrame(loop); }
    };
    const reset = (): void => { pointer = null; };

    const show = (to: Point): void => {
      if (complete) return;
      // every `every`th one is the next feature (in order), held longer; a feature still in its bloom is skipped for a tile
      let isFeature = features.length > 0 && ++played % every === 0;
      let el: HTMLElement | undefined, index = 0;
      if (isFeature) {
        const docking = bloom === 'dock' || bloom === 'bento' || bloom === 'peek';
        index = bloom === 'bento' ? landed : docking ? docked.length : featured % features.length;
        const candidate = bloom === 'bento' ? pieces[index]?.el : bloom === 'peek' ? peekNext()?.el : features[index];
        if (!candidate || isBusy(candidate)) isFeature = false;
        else { el = candidate; if (docking) busy.set(candidate, Infinity); else featured++; }
      }
      if (!el) {
        for (let i = 0; i < tiles.length && !el; i++) { const t = tiles[count++ % tiles.length]!; if (!isBusy(t)) el = t; }
        el ??= tiles[count++ % tiles.length]!;
        recent = [...recent.filter(t => t !== el), el].slice(-4);
        if (shapes) { const shape = SHAPES[count % SHAPES.length]!, base = tileH || (tileH = el.offsetHeight); el.style.width = px(Math.round(base * shape.w)); el.style.height = px(Math.round(base * shape.h)); }
      }
      const outAt = isFeature ? FEATURE_OUT_AT_MS : OUT_AT_MS;
      const inner = el.firstElementChild as HTMLElement | null;
      el.getAnimations().forEach(a => a.cancel());
      inner?.getAnimations().forEach(a => a.cancel());
      el.style.zIndex = String(++z);
      const rate = ctx.playbackRate();
      const at = (p: Point, scale: number): string => `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(${scale})`;
      if (ctx.reducedMotion()) {
        const hold = isFeature ? 1.4 : 0.5;
        el.animate([{ opacity: 0, transform: at(to, 1) }, { opacity: 1, transform: at(to, 1), offset: 0.3 / (hold + 0.6) }, { opacity: 1, transform: at(to, 1), offset: hold / (hold + 0.6) }, { opacity: 0, transform: at(to, 1) }], { duration: (hold + 0.6) * 1000 / rate, easing: 'linear' });
        return;
      }
      const lead = pointer ? { x: pointer.x - trailing.x, y: pointer.y - trailing.y } : { x: 0, y: 0 };
      const from = { x: to.x - lead.x, y: to.y - lead.y };
      if (isFeature && bloom === 'bento') { bentoJump(pieces[index]!, to); return; }
      if (isFeature && bloom === 'peek') { const piece = peekNext()!; if (piece.kind === 'card') { bentoJump(piece, to); cardsIn++; if (cardsIn >= 3) cardsDoneAt = sweep; } else { peekPicture(piece, to); picturesIn++; } return; }
      if (motion === 'jump') { jumpTile(el, to); return; }
      if (isFeature && bloom) {
        inner?.animate([{ transform: 'scale(2.8)', filter: 'brightness(2.5)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: IN_MS / rate, easing: EASE_OUT });
        if (bloom === 'dock') dock(el, index, to, from); else openBento(el, index, to, from, bloom);
        return;
      }
      if (presetTiming) {
        // `timing`: an entrance preset's move (in, and the shrink out) and fade (out), on two animations so each keeps its own easing
        const { move, fade } = presetTiming, total = outAt + Math.max(move.ms, fade.ms), o = (ms: number): number => ms / total;
        el.animate([
          { offset: 0, transform: at(from, 0), easing: move.easing },
          { offset: o(move.ms), transform: at(to, 1) },
          { offset: o(outAt), transform: at(to, 1), easing: move.easing },
          { offset: o(outAt + move.ms), transform: at(to, outScale) },
          { offset: 1, transform: at(to, outScale) },
        ], { duration: total / rate });
        el.animate([{ offset: 0, opacity: 1 }, { offset: o(outAt), opacity: 1, easing: fade.easing }, { offset: o(outAt + fade.ms), opacity: 0 }, { offset: 1, opacity: 0 }], { duration: total / rate });
        inner?.animate([{ transform: 'scale(2.8)', filter: 'brightness(2.5)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: move.ms / rate, easing: move.easing });
        return;
      }
      const total = outAt + OUT_MS;
      el.animate([
        { opacity: 1, transform: at(from, 0), easing: EASE_OUT },
        { opacity: 1, transform: at(to, 1), offset: IN_MS / total },
        { opacity: 1, transform: at(to, 1), offset: outAt / total, easing: EASE_OUT_STRONG },
        { opacity: 0, transform: at(to, outScale) },
      ], { duration: total / rate });
      inner?.animate([
        { transform: 'scale(2.8)', filter: 'brightness(2.5)' },
        { transform: 'scale(1)', filter: 'brightness(1)' },
      ], { duration: IN_MS / rate, easing: EASE_OUT });
    };

    // a cell (a picture or a pattern) that opens from the gap at its `anchor` side between `opening` and `opened`, holds, and closes again by `closed` (if given)
    const openCell = (cell: HTMLElement | undefined, shut: Rect, open: Rect, anchor: 'left' | 'right' | 'top', total: number, t: { at: number; end: number; close?: number; closed?: number }): void => {
      if (!cell) return;
      const rate = ctx.playbackRate(), o = (ms: number): number => ms / total;
      const img = cell.firstElementChild as HTMLElement | null;
      cell.getAnimations().forEach(a => a.cancel());
      cell.style.zIndex = String(ON_TOP + ++z);
      const g = (r: Rect): Keyframe => ({ transform: T(r.x, r.y), width: px(r.w), height: px(r.h) });
      const frames: Keyframe[] = [{ offset: 0, ...g(shut) }, { offset: o(t.at), ...g(shut), easing: morph.easing }, { offset: o(t.end), ...g(open) }];
      if (t.close !== undefined && t.closed !== undefined) frames.push({ offset: o(t.close), ...g(open), easing: morph.easing }, { offset: o(t.closed), ...g(shut) });
      frames.push({ offset: 1, ...g(t.closed !== undefined ? shut : open) });
      cell.animate(frames, { duration: total / rate });
      const out = t.closed ?? total;
      cell.animate([{ offset: 0, opacity: 0 }, { offset: o(t.at), opacity: 0 }, { offset: o(t.at + CELL_FADE_MS), opacity: 1 }, { offset: o(out - CELL_FADE_MS), opacity: 1 }, { offset: o(out), opacity: 0 }, { offset: 1, opacity: 0 }], { duration: total / rate });
      if (img) {
        // the picture keeps its open size, anchored at the gap, so the window opens over it; it settles from 106% as it opens
        Object.assign(img.style, { width: px(open.w), height: px(open.h), left: anchor === 'right' ? 'auto' : '0', right: anchor === 'right' ? '0' : 'auto', top: '0' });
        img.getAnimations().forEach(a => a.cancel());
        img.animate([{ offset: 0, transform: 'scale(1.06)' }, { offset: o(t.at), transform: 'scale(1.06)', easing: morph.easing }, { offset: o(t.end), transform: 'scale(1)' }, { offset: 1, transform: 'scale(1)' }], { duration: total / rate });
      }
    };

    // 'open' and 'assemble': a small bento where the card lands, two columns of its width, the card and the pattern in one, the big picture in the other
    const openBento = (card: HTMLElement, index: number, to: Point, from: Point, mode: 'open' | 'assemble'): void => {
      const rate = ctx.playbackRate(), w = card.offsetWidth, h = card.offsetHeight;
      const cardH = Math.round((1.5 * h - GAP) / 2), H = cardH * 2 + GAP;
      const W = space.offsetWidth, WH = space.offsetHeight;
      const L = to.x - w / 2, top = Math.max(EDGE, Math.min(to.y - h / 2, WH - EDGE - H)), shift = top - (to.y - h / 2);
      const right = L + 2 * w + GAP <= W - EDGE || L - w - GAP < EDGE;   // the big picture opens on the side with room
      const picX = right ? L + w + GAP : L - GAP - w;
      const at = IN_MS + PAUSE_MS, end = at + morph.ms, close = end + HOLD_MS, closed = close + morph.ms;
      const total = mode === 'open' ? closed + OUT_MS : close + OUT_MS;
      const o = (ms: number): number => ms / total;
      const picture: Rect = { x: picX, y: top, w, h: H }, pattern: Rect = { x: L, y: top + cardH + GAP, w, h: cardH };
      if (mode === 'open') {
        openCell(pictures[index], { ...picture, x: right ? picX : L - GAP, w: 0 }, picture, right ? 'left' : 'right', total, { at, end, close, closed });
        openCell(patterns[index], { ...pattern, h: 0 }, pattern, 'top', total, { at, end, close, closed });
      } else {
        // the trail's last two tiles stop where they are, then move into the bento's two cells
        const pool = [...recent.filter(t => !isBusy(t)).slice(-2).reverse()];
        for (const t of tiles) if (pool.length < 2 && !isBusy(t) && !pool.includes(t)) pool.push(t);
        pool.forEach((t, k) => {
          const cell = k === 0 ? picture : pattern;
          const cs = getComputedStyle(t), showing = parseFloat(cs.opacity) > 0.01 && cs.transform !== 'none';
          const start = showing ? cs.transform : T(to.x - w / 2, top, 0), opacity = showing ? parseFloat(cs.opacity) : 0;
          t.getAnimations().forEach(a => a.cancel());
          (t.firstElementChild as HTMLElement | null)?.getAnimations().forEach(a => a.cancel());
          busy.set(t, performance.now() + total / rate);
          t.style.zIndex = String(ON_TOP + ++z);
          t.animate([
            { offset: 0, transform: start, width: px(w), height: px(h), opacity },
            { offset: o(at), transform: start, width: px(w), height: px(h), opacity, easing: morph.easing },
            { offset: o(end), transform: T(cell.x, cell.y), width: px(cell.w), height: px(cell.h), opacity: 1 },
            { offset: o(close), transform: T(cell.x, cell.y), width: px(cell.w), height: px(cell.h), opacity: 1, easing: EASE_OUT_STRONG },
            { offset: 1, transform: T(cell.x, cell.y, 0.2), width: px(cell.w), height: px(cell.h), opacity: 0 },
          ], { duration: total / rate });
        });
      }
      busy.set(card, performance.now() + total / rate);
      card.style.zIndex = String(ON_TOP + ++z);
      const fx = from.x - w / 2, fy = from.y - h / 2 + shift;
      const frames: Keyframe[] = [
        { offset: 0, opacity: 1, transform: T(fx, fy, 0), height: px(h), easing: EASE_OUT },
        { offset: o(IN_MS), opacity: 1, transform: T(L, top), height: px(h) },
        { offset: o(at), opacity: 1, transform: T(L, top), height: px(h), easing: morph.easing },
        { offset: o(end), opacity: 1, transform: T(L, top), height: px(cardH) },
      ];
      if (mode === 'open') frames.push(
        { offset: o(close), opacity: 1, transform: T(L, top), height: px(cardH), easing: morph.easing },
        { offset: o(closed), opacity: 1, transform: T(L, top), height: px(h), easing: EASE_OUT_STRONG },
        { offset: 1, opacity: 0, transform: T(L, top, 0.2), height: px(h) },
      );
      else frames.push(
        { offset: o(close), opacity: 1, transform: T(L, top), height: px(cardH), easing: EASE_OUT_STRONG },
        { offset: 1, opacity: 0, transform: T(L, top, 0.2), height: px(cardH) },
      );
      card.animate(frames, { duration: total / rate });
    };

    // 'dock': the bento along the bottom of the window, a column per docked card (the card on top, its picture under it); where each part rests is set on it,
    // the animations carry it there (holding their first frame through a delay), so a later move starts from wherever it is
    const settle = (el: HTMLElement, rect: Rect, frames: Keyframe[], ms: number): void => {
      Object.assign(el.style, { transform: T(rect.x, rect.y), width: px(rect.w), height: px(rect.h), opacity: '1' });
      el.animate(frames, { duration: ms / ctx.playbackRate(), fill: 'backwards' });
    };
    const dock = (card: HTMLElement, index: number, to: Point, from: Point): void => {
      const w = card.offsetWidth, h = card.offsetHeight, W = space.offsetWidth, WH = space.offsetHeight;
      const regionH = Math.round(WH * 0.38), top = WH - DOCK_MARGIN - regionH, regionW = W - DOCK_MARGIN * 2;
      const cardH = Math.round(regionH * 0.42), picH = regionH - cardH - GAP;
      const n = docked.length + 1, colW = (regionW - GAP * (n - 1)) / n, colX = (k: number): number => DOCK_MARGIN + k * (colW + GAP);
      const at = IN_MS + PAUSE_MS, end = at + morph.ms, picAt = at + morph.ms * 0.6, picEnd = picAt + morph.ms;
      // the columns already there narrow to make room, from wherever they are
      const move = (el: HTMLElement, rect: Rect): void => {
        const cs = getComputedStyle(el), start = { transform: cs.transform, width: cs.width, height: cs.height };
        el.getAnimations().forEach(a => a.cancel());
        const o = at / end;
        settle(el, rect, [{ offset: 0, ...start }, { offset: o, ...start, easing: morph.easing }, { offset: 1, transform: T(rect.x, rect.y), width: px(rect.w), height: px(rect.h) }], end);
      };
      docked.forEach((d, k) => { move(d.card, { x: colX(k), y: top, w: colW, h: cardH }); move(d.picture, { x: colX(k), y: top + cardH + GAP, w: colW, h: picH }); });
      // the card lands as a tile does, then moves to its column, becoming its card
      card.getAnimations().forEach(a => a.cancel());
      card.style.zIndex = String(ON_TOP + ++z);
      const slot: Rect = { x: colX(n - 1), y: top, w: colW, h: cardH };
      settle(card, slot, [
        { offset: 0, transform: T(from.x - w / 2, from.y - h / 2, 0), width: px(w), height: px(h), easing: EASE_OUT },
        { offset: IN_MS / end, transform: T(to.x - w / 2, to.y - h / 2), width: px(w), height: px(h) },
        { offset: at / end, transform: T(to.x - w / 2, to.y - h / 2), width: px(w), height: px(h), easing: morph.easing },
        { offset: 1, transform: T(slot.x, slot.y), width: px(slot.w), height: px(slot.h) },
      ], end);
      // its picture opens from the gap under it
      const pic = pictures[index];
      if (pic) {
        const rect: Rect = { x: slot.x, y: top + cardH + GAP, w: colW, h: picH }, o = (ms: number): number => ms / picEnd;
        pic.getAnimations().forEach(a => a.cancel());
        pic.style.zIndex = String(ON_TOP + ++z);
        settle(pic, rect, [{ offset: 0, height: '0px', transform: T(rect.x, rect.y), width: px(rect.w) }, { offset: o(picAt), height: '0px', transform: T(rect.x, rect.y), width: px(rect.w), easing: morph.easing }, { offset: 1, height: px(rect.h), transform: T(rect.x, rect.y), width: px(rect.w) }], picEnd);
        pic.animate([{ offset: 0, opacity: 0 }, { offset: o(picAt), opacity: 0 }, { offset: o(picAt + CELL_FADE_MS), opacity: 1 }, { offset: 1, opacity: 1 }], { duration: picEnd / ctx.playbackRate(), fill: 'backwards' });
        const img = pic.firstElementChild as HTMLElement | null;
        if (img) {
          Object.assign(img.style, { width: '100%', height: px(picH), left: '0', right: 'auto', top: '0' });
          img.animate([{ offset: 0, transform: 'scale(1.06)' }, { offset: o(picAt), transform: 'scale(1.06)', easing: morph.easing }, { offset: 1, transform: 'scale(1)' }], { duration: picEnd / ctx.playbackRate(), fill: 'backwards' });
        }
        docked.push({ card, picture: pic });
      }
      if (docked.length >= features.length) complete = true;
    };

    // 'jump': a tile rises into its place, uncovered from its bottom edge up and scaling up a little, tilted, and with no pause falls off the bottom, turning
    // the mask a jumping tile is revealed by: shut is everything hidden above its bottom edge, open is all of it (with its own rounded corners)
    const mask = (open: boolean): string => `inset(${open ? '0' : '100%'} 0 0 0 round ${radius()})`;
    const radius = (): string => getComputedStyle(tiles[0]!).borderRadius || '0px';
    const jumpTile = (el: HTMLElement, to: Point): void => {
      const h = el.offsetHeight, tilt = (Math.random() * 2 - 1) * JUMP.tilt, turn = tilt + (Math.random() * 2 - 1) * JUMP.turn;
      const fall = space.offsetHeight - to.y + h + 40, o = (ms: number): number => ms / JUMP.total;
      const at = (dy: number, rot: number, s: number): string => `translate(${to.x}px, ${to.y + dy}px) translate(-50%, -50%) rotate(${rot}deg) scale(${s})`;
      el.animate([
        { offset: 0, opacity: 1, transform: at(h * JUMP.lift, tilt, JUMP.from), clipPath: mask(false), easing: EASE_RISE },
        { offset: o(JUMP.rise), opacity: 1, transform: at(0, tilt, 1), clipPath: mask(true), easing: EASE_FALL },
        { offset: 1, opacity: 1, transform: at(fall, turn, 1), clipPath: mask(true) },
      ], { duration: JUMP.total / ctx.playbackRate() });
    };

    // 'bento': the bento's six pieces in the order they come out of the trail, column by column (the v15 bento's first arrangement): Machine Learning's card and
    // the picture under it, the picture over Trading and Trading's card, Technology's card and the picture under it
    const pieces: { el: HTMLElement; column: number; kind: 'card' | 'picture' }[] = bloom === 'bento'
      ? ([[features[0], 0, 'card'], [pictures[0], 0, 'picture'], [pictures[1], 1, 'picture'], [features[1], 1, 'card'], [features[2], 2, 'card'], [pictures[2], 2, 'picture']] as const)
        .filter(([el]) => el).map(([el, column, kind]) => ({ el: el!, column, kind }))
      : [];
    let landed = 0;
    // where the bento sits: under `below` (the headline), as big as fits up to the v15 bento's size, in the middle across
    const bentoSlot = (column: number, kind: 'card' | 'picture'): Rect => {
      const W = space.offsetWidth, WH = space.offsetHeight;
      const areaTop = below ? below.offsetTop + below.offsetHeight + BELOW_GAP : DOCK_MARGIN, areaH = WH - DOCK_MARGIN - areaTop;
      const scale = Math.min(1, (W - DOCK_MARGIN * 2) / BENTO.w, areaH / BENTO.h);
      const bw = BENTO.w * scale, bh = BENTO.h * scale, left = (W - bw) / 2, top = areaTop + Math.max(0, (areaH - bh) / 2);
      const colW = (bw - GAP * 2) / 3, short = (bh - GAP) / 3, tall = bh - short - GAP;
      const x = left + column * (colW + GAP), cardBelow = column === 1;   // the middle column has its picture on top
      return kind === 'card' ? { x, y: cardBelow ? top + tall + GAP : top, w: colW, h: short } : { x, y: cardBelow ? top : top + short + GAP, w: colW, h: tall };
    };
    // a piece rises into its place (as a jumping tile does), then falls from there in an arc into its cell, turning straight and taking the cell's size, and lands
    // with a small squash; a card then shows its arrow, a picture settles from 106%
    const bentoJump = (piece: { el: HTMLElement; column: number; kind: 'card' | 'picture' }, to: Point): void => {
      const { el, column, kind } = piece, rate = ctx.playbackRate(), gen = generation;
      const slot = bloom === 'peek' ? peekRect(column, kind) : bentoSlot(column, kind);
      const w = tiles[0]!.offsetWidth, h = tiles[0]!.offsetHeight, tilt = (Math.random() * 2 - 1) * JUMP.tilt;
      const P = { x: to.x - w / 2, y: to.y - h / 2 };
      const land = JUMP.rise + BENTO.flight, total = land + BENTO.squash, o = (ms: number): number => ms / total;
      // the jump's rise, then the fall into the cell from the top of it, as a dropped thing falls (y = P.y - a t + b t^2, a = 0: from a stop, faster and
      // faster), sampled so each step is straight; a cell above where it rose to is reached by an arc up by about BENTO.arc first
      const dy = slot.y - P.y;
      let a = dy > 0 ? 0 : BENTO.arc * 2 + Math.sqrt(Math.max(0, (BENTO.arc * 2) ** 2 + 4 * BENTO.arc * dy));
      if (dy + a <= 0) a = -dy + BENTO.arc * 2;
      const b = dy + a;
      const frames: Keyframe[] = [
        { offset: 0, transform: T2(P.x, P.y + h * JUMP.lift, tilt, JUMP.from, JUMP.from), width: px(w), height: px(h), clipPath: mask(false), easing: EASE_RISE },
        { offset: o(JUMP.rise), transform: T2(P.x, P.y, tilt), width: px(w), height: px(h), clipPath: mask(true) },
      ];
      const STEPS = 16;
      for (let i = 1; i <= STEPS; i++) {
        const t = i / STEPS, grow = t * t * (3 - 2 * t);
        frames.push({ offset: o(JUMP.rise + BENTO.flight * t), transform: T2(P.x + (slot.x - P.x) * t, P.y - a * t + b * t * t, tilt * (1 - t)), width: px(w + (slot.w - w) * grow), height: px(h + (slot.h - h) * grow) });
      }
      frames.push(
        { offset: o(land + BENTO.squash * 0.45), transform: T2(slot.x, slot.y, 0, 1.015, 0.95), width: px(slot.w), height: px(slot.h), easing: EASE_OUT },
        { offset: 1, transform: T2(slot.x, slot.y, 0), width: px(slot.w), height: px(slot.h), clipPath: mask(true) },
      );
      el.getAnimations().forEach(an => an.cancel());
      // 'peek': in the stack as any tile, so every card that comes after (the trail's and the pictures) goes in front of the row; the v15 bento stays on top
      el.style.zIndex = String((bloom === 'peek' ? 0 : ON_TOP) + ++z);
      Object.assign(el.style, { transform: T2(slot.x, slot.y, 0), width: px(slot.w), height: px(slot.h), opacity: '1' });
      el.animate(frames, { duration: total / rate, fill: 'backwards' });
      const img = kind === 'picture' ? el.firstElementChild as HTMLElement | null : null;
      if (img) {
        // the picture fills its window at every size, and settles from 106% as it lands
        Object.assign(img.style, { width: '100%', height: '100%', left: '0', right: 'auto', top: '0', bottom: 'auto' });
        img.getAnimations().forEach(an => an.cancel());
        img.animate([{ offset: 0, transform: 'scale(1.06)' }, { offset: o(land), transform: 'scale(1.06)', easing: morph.easing }, { offset: 1, transform: 'scale(1)' }], { duration: (land + morph.ms) / rate, fill: 'backwards' });
      }
      if (kind === 'card') window.setTimeout(() => { if (gen === generation) el.setAttribute('data-docked', ''); }, land / rate);
      if (bloom !== 'bento') return;
      landed++;
      if (landed >= pieces.length) complete = true;
    };

    // 'peek': the pieces in order (the three cards, then, in a sweep after the one the last card came in, the three pictures), where each goes, and the drop of a picture
    let sweep = 0, lastMove = 0, cardsIn = 0, picturesIn = 0, cardsDoneAt = Infinity;
    const peekNext = (): { el: HTMLElement; column: number; kind: 'card' | 'picture' } | null => {
      if (cardsIn < 3) return features[cardsIn] ? { el: features[cardsIn]!, column: cardsIn, kind: 'card' } : null;
      if (sweep > cardsDoneAt && picturesIn < 3 && pictures[picturesIn]) return { el: pictures[picturesIn]!, column: picturesIn, kind: 'picture' };
      return null;
    };
    const peekRect = (column: number, kind: 'card' | 'picture'): Rect => {
      const W = space.offsetWidth, colW = (W - PEEK.margin * 2 - GAP * 2) / 3, short = Math.round(colW * PEEK.cardRatio), tall = short * 2 + GAP;
      const x = PEEK.margin + column * (colW + GAP), top = viewH - PEEK.show;
      return kind === 'card' ? { x, y: top, w: colW, h: short } : { x, y: top + short + GAP, w: colW, h: tall };
    };
    // the scenes, from the window's height. 'peek': the component grows to hold the bento under the window. `scroll`: the cells ride up from `peek` above the
    // bottom to `inset` from the top (pinAt of scrolling), then the first slide forms (`full`: the bento fills the window from the start, already pinned, and the
    // first slide forms over SCROLL.fullPush windows of scrolling) and holds; then Trading's (b), Technology's (c), and the end: the white card grows (d) and fades (e)
    function measureScene(): void {
      if (bloom === 'peek') { const cell = peekRect(0, 'picture'); root.style.height = px(cell.y + cell.h + PEEK.margin); }
      pinAt = full ? 0 : viewH - SCROLL.peek - SCROLL.inset;
      pushEnd = pinAt + viewH * (full ? SCROLL.fullPush : SCROLL.push); photoEnd = pushEnd + (full ? viewH * SCROLL.photo : 0);   // (the peeking cards: the photo opens with the pattern, so no scroll of its own)
      bStart = photoEnd + viewH * SCROLL.rest; bEnd = bStart + viewH * SCROLL.move; cStart = bEnd + viewH * SCROLL.rest; cEnd = cStart + viewH * SCROLL.move;
      dStart = cEnd + viewH * SCROLL.rest; dEnd = dStart + viewH * SCROLL.grow; eEnd = dEnd + viewH * SCROLL.fade;
      if (!scroll) return;
      const length = viewH + photoEnd + viewH * (SCROLL.rest * 3 + SCROLL.move * 2 + SCROLL.grow + SCROLL.fade + SCROLL.hold);
      if (!over) root.style.height = px(length);
      else { sceneLength = dEnd + viewH + 2; holdLength(); }   // (`over`: the page scrolls just far enough for the white card to fill the window)
    }
    measureScene();
    const resizeWatch = new ResizeObserver(() => { const h = windowH(); if (h && Math.abs(h - viewH) > 0.5) { viewH = h; measureScene(); relayout(); } });
    resizeWatch.observe(probe);
    // a picture rises (as a jumping tile does), then falls, in front of the cards, to the gap under its card, narrowing into it as it arrives; then it opens downward
    // from the gap to its full height, its picture settling from 106%
    const peekPicture = (piece: { el: HTMLElement; column: number }, to: Point): void => {
      const { el, column } = piece, rate = ctx.playbackRate();
      const cell = peekRect(column, 'picture'), w = tiles[0]!.offsetWidth, h = tiles[0]!.offsetHeight, tilt = (Math.random() * 2 - 1) * JUMP.tilt;
      const P = { x: to.x - w / 2, y: to.y - h / 2 }, dy = cell.y - P.y;
      const land = JUMP.rise + BENTO.flight, total = land + morph.ms, o = (ms: number): number => ms / total;
      const frames: Keyframe[] = [
        { offset: 0, transform: T2(P.x, P.y + h * JUMP.lift, tilt, JUMP.from, JUMP.from), width: px(w), height: px(h), clipPath: mask(false), easing: EASE_RISE },
        { offset: o(JUMP.rise), transform: T2(P.x, P.y, tilt), width: px(w), height: px(h), clipPath: mask(true) },
      ];
      const STEPS = 16;
      for (let i = 1; i <= STEPS; i++) {
        const t = i / STEPS, grow = t * t * (3 - 2 * t), into = Math.max(0, (t - 0.6) / 0.4);   // it narrows into the gap over the last part of the fall
        frames.push({ offset: o(JUMP.rise + BENTO.flight * t), transform: T2(P.x + (cell.x - P.x) * t, P.y + Math.max(dy, 0) * t * t + Math.min(dy, 0) * t, tilt * (1 - t)), width: px(w + (cell.w - w) * grow), height: px(h * (1 - into)), clipPath: mask(true), ...(i === STEPS ? { easing: morph.easing } : {}) });
      }
      frames.push({ offset: 1, transform: T2(cell.x, cell.y, 0), width: px(cell.w), height: px(cell.h), clipPath: mask(true) });
      el.getAnimations().forEach(an => an.cancel());
      el.style.zIndex = String(++z);   // in front of the cards (it comes after them), so it is seen falling to its place
      Object.assign(el.style, { transform: T2(cell.x, cell.y, 0), width: px(cell.w), height: px(cell.h), opacity: '1' });
      el.animate(frames, { duration: total / rate, fill: 'backwards' });
      const img = el.firstElementChild as HTMLElement | null;
      if (img) {
        Object.assign(img.style, { width: '100%', height: px(cell.h), left: '0', right: 'auto', top: '0', bottom: 'auto' });   // the window opens over it
        img.getAnimations().forEach(an => an.cancel());
        img.animate([{ offset: 0, transform: 'scale(1.06)' }, { offset: o(land), transform: 'scale(1.06)', easing: morph.easing }, { offset: 1, transform: 'scale(1)' }], { duration: total / rate, fill: 'backwards' });
      }
    };

    // `scroll`: the stage held while the layer comes up, the headline drifting and dimming, and the layer's split once it is pinned
    const scroller = scrollerOf(root);
    const slab = (name: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-slab="${name}"]`);
    const slabs = { ml: slab('ml'), photo: slab('photo'), pattern: slab('pattern'), trading: slab('trading'), tech: slab('tech'), pattern2: slab('pattern2'), photo2: slab('photo2'), pattern4: slab('pattern4'), photo3: slab('photo3'), photo4: slab('photo4'), pattern3: slab('pattern3'), page: slab('page'), lead1: slab('lead1'), lead2: slab('lead2'), lead3: slab('lead3') };
    // `shuffle`, once per load: the three cards' colours from the palette, the patterns from the trail's accent patterns, the photos from the component's
    // large photos, and which of the Technology slide's right-hand places is the white card (the other two take the photos)
    let techOrder = [slabs.photo3, slabs.photo4, slabs.pattern3];
    if (scroll && shuffle) {
      // the colours by theme, and a card keeps its colour all the way (it never changes on its way to its slide). Theme 1 is the three peeking cards and the first
      // slide's pattern, its four colours; Trading's and Technology's cards are also on their own slides (themes 2 and 3), so each takes a colour its two themes
      // share (Technology: theme 1 and 3's; Trading: theme 1 and 2's, not Technology's); Machine Learning and the first pattern take theme 1's other two; Trading's
      // two patterns take theme 2 colours that neither card next to them in the moves has (Machine Learning's, Technology's)
      const srcs = (sel: string): string[] => [...new Set([...root.querySelectorAll<HTMLImageElement>(sel)].map(img => img.src).filter(Boolean))];
      // the accent patterns, by their mark (`data-accent`: which accent, drawn live by accent-pattern.ts; its file name may be lost in a packed copy)
      const accentList = [...new Map([...root.querySelectorAll<HTMLImageElement>('[data-motion="tile"] img[data-accent]')].map(img => [img.dataset.accent!, img.src] as const)).entries()];
      const accents = accentList.map(([, src]) => src);
      const patternIn = (hue: string): [string, string] | undefined => shuffled(accentList.filter(([key]) => ACCENT_HUE[key] === hue))[0];
      const [t1, t2, t3] = THEMES as [string[], string[], string[]];
      const first = (list: string[]): string => shuffled(list)[0]!;
      const teHue = first(t1.filter(h => t3.includes(h)));
      const trHue = first(t1.filter(h => t2.includes(h) && h !== teHue));
      const [mlHue, p1Hue] = shuffled(t1.filter(h => h !== teHue && h !== trHue)) as [string, string];
      const t2Patterns = shuffled(t2.filter(h => ![trHue, teHue, mlHue].includes(h))).concat(shuffled(t2.filter(h => h !== trHue && [teHue, mlHue].includes(h))));
      [[slabs.ml, mlHue], [slabs.trading, trHue], [slabs.tech, teHue]].forEach(([el, hue]) => { const e = el as HTMLElement | null, c = colourOf(hue as string); const t = (cardTitles ? e?.querySelector<HTMLElement>('.homepage-trail__slab-face') : null) ?? e; if (t) { t.style.backgroundColor = c.bg; t.style.color = c.text; } });   // (`cardTitles`: on the card's face, which the card preset presses)
      // (`accentEnd`: the last card's pattern, a theme 3 colour that is not Technology's card's nor one of Trading's patterns, which it follows)
      const endHue = shuffled(t3.filter(h => h !== teHue && !t2Patterns.slice(0, 2).includes(h)))[0] ?? shuffled(t3.filter(h => h !== teHue))[0]!;
      const patterns = [patternIn(p1Hue), patternIn(t2Patterns[0]!), patternIn(t2Patterns[1]!), patternIn(endHue)];
      [slabs.pattern, slabs.pattern2, slabs.pattern4, slabs.pattern3].forEach((el, k) => { const img = el?.querySelector('img'), chosen = patterns[k]; if (img && chosen) { img.dataset.accent = chosen[0]; img.src = chosen[1]; } });
      // one photo per shot (two of the files are the same shot cropped differently: SAME_SHOT), so no shot shows twice on one screen; with more cells than shots the
      // last cell of the first bento (Technology's photo) repeats a shot of Technology's slide, the furthest away, in its other crop when it has one
      const pool = srcs('[data-motion="feature-picture"] img, [data-motion="bento-picture"] img, [data-slab^="photo"] img');
      // every picture it can draw is loaded now, even those it did not draw this time (hidden pictures may never load by themselves), so a copy of the page
      // that packs in the files the page loads has them all
      for (const src of [...pool, ...accents]) { const img = new Image(); img.src = src; }
      const byShot = new Map<string, string[]>();
      for (const src of pool) { const key = shotOf(src); byShot.set(key, [...(byShot.get(key) ?? []), src]); }
      const photos = shuffled([...byShot.values()].map(list => shuffled(list)[0]!));
      const cells = [slabs.photo, slabs.photo2, slabs.photo3, slabs.photo4, slabs.lead1, slabs.lead2, slabs.lead3];
      if (photos.length < cells.length) { const shot = byShot.get(shotOf(photos[3] ?? photos[0]!))!; photos[6] = shot.find(src => src !== photos[3]) ?? shot[0]!; }
      cells.forEach((el, k) => { const img = el?.querySelector('img'); if (img && photos[k]) img.src = photos[k]!; });
      const white = Math.floor(Math.random() * 3), others = [slabs.photo3, slabs.photo4];
      techOrder = [0, 1, 2].map(k => k === white ? slabs.pattern3 : others.shift()!);
    }
    const bigText = (el: HTMLElement | null): HTMLElement[] => el ? [...el.querySelectorAll<HTMLElement>('p:not(.homepage-trail__slab-small)')] : [];
    const text = { ml: bigText(slabs.ml), trading: bigText(slabs.trading), tech: bigText(slabs.tech) };
    const smallText = [...root.querySelectorAll<HTMLElement>('.homepage-trail__slab-small, .homepage-trail__slab-circle')];   // (the arrows go with the titles)
    const lightsEl = scroll ? root.querySelector<HTMLElement>('.page-intro-pattern__lights') : null;
    let lightsAnim: Animation | null = null;
    // the dot field's lights (1 = dark, 0 = light), scrubbed: an animation held at a time, which the field reads; made again if something cancelled it
    const setLights = (light: number): void => {
      if (!lightsEl) return;
      if (!lightsAnim || lightsAnim.playState === 'idle') { lightsAnim = lightsEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, fill: 'both' }); lightsAnim.pause(); }
      lightsAnim.currentTime = light * 1000;
    };
    let scrollFrame = 0;
    const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
    const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));
    const place = (el: HTMLElement | null, left: number, y: number, wd: number, ht: number): void => {
      if (!el) return;
      el.style.left = px(left); el.style.top = px(y); el.style.width = px(Math.max(0, wd)); el.style.height = px(Math.max(0, ht));   // (left and top: an entrance preset may move them with transform)
      el.style.visibility = wd < 0.5 || ht < 0.5 ? 'hidden' : 'visible';
    };
    // a cell's picture: the size it has when its cell is open, anchored at the edge the cell opens from or is pushed towards, so the cell is a window over it
    const fit = (el: HTMLElement | null, w: string, h: string, anchor: { x: 'left' | 'right'; y: 'top' | 'bottom' }): void => {
      const img = el?.firstElementChild as HTMLElement | null;
      if (!img) return;
      Object.assign(img.style, { width: w, height: h, left: anchor.x === 'left' ? '0' : 'auto', right: anchor.x === 'right' ? '0' : 'auto', top: anchor.y === 'top' ? '0' : 'auto', bottom: anchor.y === 'bottom' ? '0' : 'auto' });
    };
    const fade = (els: HTMLElement[], o: number): void => els.forEach(el => { el.style.opacity = String(o); });
    // the cells where the storyboard has them at this much scrolling
    const layout = (scrolled: number): void => {
      if (!slabs.ml) return;
      const W = space.offsetWidth;
      // the text: the cards' small titles go as soon as the cells start to move; each slide's large title and text come in once its card has arrived, and go as
      // soon as the next move starts
      fade(smallText, 1 - clamp01(scrolled / SCROLL.textOut));
      fade(text.ml, Math.min(clamp01((scrolled - pushEnd) / SCROLL.textIn), 1 - clamp01((scrolled - bStart) / SCROLL.textOut)));
      fade(text.trading, Math.min(clamp01((scrolled - bEnd) / SCROLL.textIn), 1 - clamp01((scrolled - cStart) / SCROLL.textOut)));
      fade(text.tech, clamp01((scrolled - cEnd) / SCROLL.textIn));
      if (scrolled < bStart) {
        // the first slide forms. The four widths: Machine Learning widens all the way from the first frame's to its slide's, in a straight line with the scroll; the
        // pattern opens through the storyboard's frames; Trading and Technology share what is left, until none is
        const at = full ? clamp01(scrolled / pushEnd) : scrolled / pinAt;   // (`full`: the pattern opens through the storyboard's frames over the whole push)
        let i = 0; while (i < STORY.length - 2 && at > STORY[i + 1]!.at) i++;
        const a = STORY[i]!, b = STORY[i + 1]!, tt = clamp01((at - a.at) / (b.at - a.at));
        const ml = lerp(STORY[0]!.w[0], SLIDE_ML, clamp01(scrolled / pushEnd)), pattern = (full ? at >= 1 : scrolled >= pinAt) ? STORY[STORY.length - 1]!.w[1] : lerp(a.w[1], b.w[1], tt);
        const storyTotal = STORY[0]!.w.reduce((n, v) => n + v + Math.min(GAP, v), 0);   // the boxes' total in the storyboard (1384 at 1440)
        const rest = Math.max(0, storyTotal - (ml + Math.min(GAP, ml)) - (pattern + Math.min(GAP, pattern))) / 2;   // a box each for Trading and Technology
        const side = rest > 2 * GAP ? rest - GAP : rest / 2;   // its visible part (the gutter closing as it goes)
        const w = [ml, pattern, side, side];
        // each cell's box is its visible part and a gutter of up to 8px; the boxes fill the width but for the margins
        const boxes = w.map(v => v + Math.min(GAP, v)), scale = (W - SCROLL.inset * 2 + GAP) / boxes.reduce((n, b) => n + b, 0);
        const top = full ? SCROLL.inset : Math.max(SCROLL.inset, viewH - SCROLL.peek - scrolled), h = Math.max(viewH - SCROLL.inset - top, SCROLL.card);
        let x = SCROLL.inset;
        const xs = boxes.map(b => { const at = x; x += b * scale; return at; });
        const width = (k: number): number => Math.max(0, boxes[k]! * scale - Math.min(GAP, w[k]!));
        // the photo over the pattern in their column: with the peeking cards it comes in with the pattern, the column opening with both in it (half each), so
        // the slide forms in one movement; with `full` it opens down from the top of the column once the push is done
        const q = full ? clamp01((scrolled - pushEnd) / (photoEnd - pushEnd)) : 1, photoH = q * (h - GAP) / 2, gap = Math.min(GAP, photoH);
        place(slabs.photo, xs[1]!, top, width(1), photoH);
        place(slabs.pattern, xs[1]!, top + photoH + gap, width(1), h - photoH - gap);
        if (full) {
          // the full-screen bento as the v15 homepage bento: a short card over a tall photo, then flipped, then as the first (a card a third of the column, 8px
          // between); Machine Learning's card grows down to the whole height as the push goes, its photo closing into the gap under it
          const short = (h - GAP) / 3, tall = h - short - GAP, grow = clamp01(scrolled / pushEnd), mlH = lerp(short, h, grow * grow * (3 - 2 * grow));
          const leadH = h - mlH - Math.min(GAP, h - mlH);
          place(slabs.ml, xs[0]!, top, width(0), mlH);
          place(slabs.lead1, xs[0]!, top + mlH + Math.min(GAP, h - mlH), width(0), leadH);
          place(slabs.lead2, xs[2]!, top, width(2), tall);
          place(slabs.trading, xs[2]!, top + tall + GAP, width(2), short);
          place(slabs.tech, xs[3]!, top, width(3), short);
          place(slabs.lead3, xs[3]!, top + short + GAP, width(3), tall);
          // each photo keeps its open size, anchored at the top (the window closes over it)
          fit(slabs.lead1, '100%', px(tall), { x: 'left', y: 'top' });
          fit(slabs.lead2, '100%', '100%', { x: 'left', y: 'top' });
          fit(slabs.lead3, '100%', '100%', { x: 'left', y: 'top' });
        } else {
          place(slabs.ml, xs[0]!, top, width(0), h);
          place(slabs.trading, xs[2]!, top, width(2), h);
          place(slabs.tech, xs[3]!, top, width(3), h);
          for (const el of [slabs.lead1, slabs.lead2, slabs.lead3]) place(el, 0, 0, 0, 0);
        }
        for (const el of [slabs.pattern2, slabs.photo2, slabs.pattern4, slabs.photo3, slabs.photo4, slabs.pattern3]) place(el, 0, 0, 0, 0);
        if (slabs.page) slabs.page.style.opacity = '0';
        if (lightsAnim) setLights(0);
        // the photo keeps its open size, anchored at the top (the window opens over it); the pattern keeps the column's full height, anchored at the bottom
        fit(slabs.photo, '100%', px((h - GAP) / 2), { x: 'left', y: 'top' });
        fit(slabs.pattern, '100%', px(h), { x: 'left', y: 'bottom' });
        return;
      }
      for (const el of [slabs.lead1, slabs.lead2, slabs.lead3]) place(el, 0, 0, 0, 0);
      // the slides: the left half and the right half of the window, each a column (at 1440: 680 and 688, 8px between)
      const inner = W - SCROLL.inset * 2, L = Math.round((inner - GAP) * SLIDE_ML / (SLIDE_ML + SLIDE_RIGHT)), R = inner - GAP - L;
      const xL = SCROLL.inset, xR = SCROLL.inset + L + GAP, top = SCROLL.inset, H = viewH - SCROLL.inset * 2, half = (H - GAP) / 2;
      const b = clamp01((scrolled - bStart) / (bEnd - bStart)), c = clamp01((scrolled - cStart) / (cEnd - cStart));
      // Machine Learning to Trading, sideways: at the left, the chartreuse pattern over the hands opens from the gap at Machine Learning's right (the middle) and
      // pushes it to the left edge until it has gone; at the right, Trading opens from the middle gap and pushes the photo and the green pattern off the right edge
      const wL = b * L, mlW = L - wL - Math.min(GAP, wL), colX = xL + L - wL;   // the column's left edge: it opens leftwards from the middle
      const wT = b * R, rightW = R - wT - Math.min(GAP, wT);
      place(slabs.ml, xL, top, mlW, H);
      place(slabs.photo, xR + wT + Math.min(GAP, wT), top, rightW, half);
      place(slabs.pattern, xR + wT + Math.min(GAP, wT), top + half + GAP, rightW, half);
      fit(slabs.photo, px(R), px(half), { x: 'right', y: 'top' });
      fit(slabs.pattern, px(R), px(half), { x: 'right', y: 'top' });
      // Trading to Technology: at the left, Technology opens from the gap between the chartreuse pattern and the hands and pushes them up and down until they
      // have gone; at the right, the photo over the indigo pattern opens from the middle gap and pushes Trading off the right edge
      const h1 = (1 - c) * half, g = Math.min(GAP, h1), techH = Math.max(0, H - 2 * h1 - 2 * g);
      // its lower half is two cells side by side, the hands and the plum pattern, half each, as Technology's is
      const handsGap = Math.min(GAP, wL), handsW = (wL - handsGap) / 2, handsFull = (L - GAP) / 2;
      place(slabs.pattern2, colX, top, wL, h1);
      place(slabs.photo2, colX, top + H - h1, handsW, h1);
      place(slabs.pattern4, colX + handsW + handsGap, top + H - h1, wL - handsW - handsGap, h1);
      place(slabs.tech, xL, top + h1 + g, L, c > 0 ? techH : 0);
      fit(slabs.pattern2, px(L), px(half), { x: 'right', y: 'top' });   // (anchored at the middle, the edge the column opens from)
      fit(slabs.photo2, px(handsFull), px(half), { x: 'right', y: 'bottom' });
      fit(slabs.pattern4, px(L - GAP - handsFull), px(half), { x: 'right', y: 'bottom' });
      const wN = c * R;
      place(slabs.trading, xR + wN + Math.min(GAP, wN), top, wT - wN - Math.min(GAP, wN), H);
      // its lower half is two cells side by side, the laptop and the indigo pattern, each half the column (at 1440: 336 and 344)
      const lowGap = Math.min(GAP, wN), laptopW = (wN - lowGap) * SPLIT, laptopFull = (R - GAP) * SPLIT;
      // the three places (the top, the lower left, the lower right), now and when open; who is where is techOrder (the white card's place may change, `shuffle`)
      const techCells = [
        { x: xR, y: top, w: wN, h: half, open: { x: xR, w: R } },
        { x: xR, y: top + half + GAP, w: laptopW, h: half, open: { x: xR, w: laptopFull } },
        { x: xR + laptopW + lowGap, y: top + half + GAP, w: wN - laptopW - lowGap, h: half, open: { x: xR + laptopFull + GAP, w: R - GAP - laptopFull } },
      ];
      techOrder.forEach((el, k) => { const c = techCells[k]!; place(el, c.x, c.y, c.w, c.h); });
      // the end: the white card (the page's colour and dots) grows from its cell to fill the whole window, edge to edge, its corners going square; then, the dot
      // field having gone light behind it, it fades out into the field: the page, white with its pattern
      const d = clamp01((scrolled - dStart) / (dEnd - dStart)), e = clamp01((scrolled - dEnd) / (eEnd - dEnd));
      const endCell = slabs.pattern3, endImg = endCell?.firstElementChild as HTMLElement | null;
      techOrder.forEach((el, k) => { if (el !== endCell) fit(el, px(techCells[k]!.open.w), px(half), { x: 'left', y: 'top' }); });
      // `accentEnd`: the last card is an accent pattern, and stays one all the way as it grows (the card a window onto the pattern, which holds still)
      if (accentEnd && endImg) Object.assign(endImg.style, { width: '100%', height: '100%', left: '0', top: '0', opacity: '1' });
      if (d > 0 && endCell) {
        const at = techCells[techOrder.indexOf(endCell)]!, from = { x: at.open.x, y: at.y, w: at.open.w, h: half }, ease = d * d * (3 - 2 * d);
        // `over`: it grows to the window less its margins (32px all round), its corners kept, as a clicked card does; handOff then snaps it to the window.
        // Alone (the component view) it grows to the whole window, its corners going square, and fades into the field
        const m = over ? SCROLL.inset : 0;
        place(endCell, lerp(from.x, m, ease), lerp(from.y, m, ease), lerp(from.w, W - 2 * m, ease), lerp(from.h, viewH - 2 * m, ease));
        endCell.style.zIndex = '1';
        endCell.style.borderRadius = px(over ? 24 : 24 * (1 - ease));
        if (endImg) Object.assign(endImg.style, { width: '100%', height: '100%', left: '0', top: '0' });   // the pattern fills it as it grows
        // under it the other cells go
        for (const el of [slabs.tech, slabs.photo3, slabs.photo4, slabs.trading]) if (el && d >= 1) el.style.visibility = 'hidden';
      } else if (endCell) {
        endCell.style.removeProperty('z-index'); endCell.style.removeProperty('border-radius');
      }
      if (over) { if (d >= 1) handOff(); return; }   // (`over`: once the white card fills the window it hands over to the page, see handOff)
      if (endCell) endCell.style.opacity = String(1 - clamp01((e - 0.4) / 0.6));
      // the field goes light first (hidden under the full-window card), then the card fades into it
      if (lightsAnim || e > 0) setLights(clamp01(e / 0.4));
    };
    // `over`: the white card fills the window, so the homepage comes in under it as with the panel (v9): the page goes back to the top (unseen) and is held there a
    // moment, the page's sections are let in (`lab:release-page`) and open as they would have with the page, the dot field goes light and the card fades into it
    let unlockTimer = 0, releaseTimer = 0, unlockNow = (): void => {}, wasOnPage = false;
    // `cardZoom`: a click on a focus area's card in the slides zooms it to fill the window (its words go first, 280ms), while the dark dot field around it turns
    // to the light one (the white page with its dot pattern), then it fades out into it (450ms). The page holds there: no more scrolling, the scene stays (a replay starts it again).
    let navigated = false, zoomTimer = 0, stopZoomLock = (): void => {};
    const zoomFrom = (card: HTMLElement): void => {
      if (navigated || released || !scrolledAway || card.style.visibility === 'hidden' || card.offsetWidth < 40) return;
      navigated = true; pointer = null;
      root.setAttribute('data-trail-navigated', '');
      const scrollerEl = scroller === window ? document.scrollingElement as HTMLElement : scroller as HTMLElement;
      const overflow = scrollerEl.style.overflowY;
      scrollerEl.style.overflowY = 'hidden';
      // (a lock outlives nothing: once the lab has built the page again, a replay, this scene is gone and its lock lets go at the first wheel)
      const stop = (ev: Event): void => { if (!root.isConnected) { scrollerEl.removeEventListener('wheel', stop); scrollerEl.removeEventListener('touchmove', stop); return; } ev.preventDefault(); };
      scrollerEl.addEventListener('wheel', stop, { passive: false });
      scrollerEl.addEventListener('touchmove', stop, { passive: false });
      stopZoomLock = () => { scrollerEl.style.overflowY = overflow === 'hidden' ? '' : overflow; scrollerEl.removeEventListener('wheel', stop); scrollerEl.removeEventListener('touchmove', stop); stopZoomLock = () => {}; };
      const rate = ctx.playbackRate(), ms = (msOf('duration.280', ctx.raw) || 280) / rate, easing = easingOf('easing.expressive-standard', ctx.raw);
      const panelEl = card.offsetParent as HTMLElement | null, W = panelEl?.offsetWidth ?? card.offsetWidth;
      // the words go first, quickly; the card comes to the front and grows from where it is to the window less its margins (32px all round), its corners as
      // they are; it holds a beat (HOLD.card); then, snappily (250ms), it fills the window edge to edge in its colour, its corners going square; once it fills
      // it, the dot field turns light under it and it fades into the white page (400ms)
      for (const el of card.querySelectorAll<HTMLElement>('p, .homepage-trail__slab-circle')) el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 150 / rate, fill: 'forwards' });
      card.style.zIndex = '3';
      const face = card.querySelector<HTMLElement>('.homepage-trail__slab-face');
      const m = SCROLL.inset;
      const framed = card.animate([
        { left: card.style.left, top: card.style.top, width: card.style.width, height: card.style.height },
        { left: px(m), top: px(m), width: px(W - 2 * m), height: px(viewH - 2 * m) },
      ], { duration: ms, easing, fill: 'forwards' });
      void framed.finished.then(() => {
        if (!navigated) return;
        for (const el of Object.values(slabs)) if (el && el !== card) el.style.visibility = 'hidden';   // (round it, the dark dot field)
        zoomTimer = window.setTimeout(() => {
          if (!navigated || !root.isConnected) return;
          const snap = (msOf('duration.250', ctx.raw) || 250) / rate, snapEasing = easingOf('easing.productive-standard', ctx.raw);
          for (const el of [card, face]) el?.animate([{ borderRadius: getComputedStyle(el).borderRadius }, { borderRadius: '0px' }], { duration: snap, easing: snapEasing, fill: 'forwards' });
          // it fills the window in its colour; then, the window all card, the dot field turns light under it (unseen) and the card fades into the white page
          const full = card.animate([
            { left: px(m), top: px(m), width: px(W - 2 * m), height: px(viewH - 2 * m) },
            { left: '0px', top: '0px', width: px(W), height: px(viewH) },
          ], { duration: snap, easing: snapEasing, fill: 'forwards' });
          void full.finished.then(() => {
            if (!navigated) return;
            setLights(1);
            card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400 / rate, easing: 'ease-out', fill: 'forwards' });
          }).catch(() => {});
        }, HOLD.card / rate);
      }).catch(() => {});
    };
    // `cardScroll`: a peeking card, clicked before the page has scrolled, glides the page to its slide (Machine Learning's once its photo is open, Trading's,
    // Technology's), and the cards move there with the scroll
    const scrollToSlide = (card: HTMLElement): void => {
      // (past the slide's end by its text's fade in, SCROLL.textIn, so its title and text are in; still well before the next move, SCROLL.rest)
      const at = (card === slabs.ml ? photoEnd : card === slabs.trading ? bEnd : cEnd) + SCROLL.textIn + 10;
      const zoom = root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1;
      const behavior: ScrollBehavior = ctx.reducedMotion() ? 'auto' : 'smooth';
      if (over) { (scroller === window ? window : scroller as HTMLElement).scrollTo({ top: at * zoom, behavior }); return; }
      const top = scroller === window ? 0 : (scroller as HTMLElement).getBoundingClientRect().top, scrolled = Math.max(0, (top - root.getBoundingClientRect().top) / zoom);
      (scroller === window ? window : scroller as HTMLElement).scrollBy({ top: (at - scrolled) * zoom, behavior });
    };
    const zoomCards = cardZoom || cardScroll ? [slabs.ml, slabs.trading, slabs.tech].filter((el): el is HTMLElement => Boolean(el)) : [];
    const zoomOff = zoomCards.map(card => {
      const on = (): void => { if (scrolledAway) { if (cardZoom) zoomFrom(card); } else if (cardScroll && !navigated && !released) scrollToSlide(card); };
      card.addEventListener('click', on);
      return () => card.removeEventListener('click', on);
    });
    const handOff = (): void => {
      if (released || !root.isConnected) return;
      released = true; pointer = null;
      root.setAttribute('data-trail-released', '');
      const endCell = slabs.pattern3;
      for (const el of Object.values(slabs)) if (el && el !== endCell) el.style.visibility = 'hidden';
      const m = SCROLL.inset, W = (endCell?.offsetParent as HTMLElement | null)?.offsetWidth ?? root.offsetWidth;
      if (endCell) Object.assign(endCell.style, { left: px(m), top: px(m), width: px(W - 2 * m), height: px(viewH - 2 * m), borderRadius: '24px', zIndex: '1', opacity: '1' });
      const scrollerEl = scroller === window ? document.scrollingElement as HTMLElement : scroller as HTMLElement;
      gridEl()?.style.removeProperty('min-height');
      scrollerEl.scrollTop = 0;
      const overflow = scrollerEl.style.overflowY;
      scrollerEl.style.overflowY = 'hidden';
      const stop = (ev: Event): void => { if (!root.isConnected) { scrollerEl.removeEventListener('wheel', stop); scrollerEl.removeEventListener('touchmove', stop); return; } ev.preventDefault(); };
      scrollerEl.addEventListener('wheel', stop, { passive: false });
      scrollerEl.addEventListener('touchmove', stop, { passive: false });
      // (after a replay the page is the new scene's: only the listeners go, its scroll and overflow are left alone)
      const unlock = (): void => { if (!root.isConnected) { scrollerEl.removeEventListener('wheel', stop); scrollerEl.removeEventListener('touchmove', stop); unlockNow = () => {}; return; } scrollerEl.style.overflowY = overflow === 'hidden' ? '' : overflow; scrollerEl.removeEventListener('wheel', stop); scrollerEl.removeEventListener('touchmove', stop); scrollerEl.scrollTop = 0; unlockNow = () => {}; };
      unlockNow = unlock;
      unlockTimer = window.setTimeout(unlock, PANEL.settle / ctx.playbackRate());
      const rate = ctx.playbackRate();
      // as a clicked card: framed by its margins it holds a beat (HOLD.card), then snaps (250ms) to the whole window, its corners square, keeping its colour and
      // pattern; then the field turns light under it (unseen) and, once that has been drawn, the homepage comes in as the card fades out
      releaseTimer = window.setTimeout(() => {
        if (!root.isConnected || !endCell) return;
        const snap = (msOf('duration.250', ctx.raw) || 250) / rate, snapEasing = easingOf('easing.productive-standard', ctx.raw);
        const full = endCell.animate([
          { left: px(m), top: px(m), width: px(W - 2 * m), height: px(viewH - 2 * m), borderRadius: '24px' },
          { left: '0px', top: '0px', width: px(W), height: px(viewH), borderRadius: '0px' },
        ], { duration: snap, easing: snapEasing, fill: 'forwards' });
        void full.finished.then(() => {
          if (!root.isConnected) return;
          Object.assign(endCell.style, { left: '0px', top: '0px', width: px(W), height: px(viewH), borderRadius: '0px' });
          full.cancel();
          setLights(1);
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!root.isConnected) return;
            root.dispatchEvent(new CustomEvent('lab:release-page', { bubbles: true, detail: releaseDetail }));
            endCell.animate([{ opacity: 1 }, { opacity: 0 }], { duration: PANEL.fade / rate, easing: 'ease-out', fill: 'forwards' });
          })));
        }).catch(() => {});
      }, HOLD.card / rate);
    };
    // the scene is placed as the page scrolls, in the scroll event itself (a browser sends one a frame, before the frame's animation callbacks), so
    // whatever draws over the cards in that frame (the live accent patterns) sees them where they are, not where they were a frame ago
    const placeScene = (): void => {
        cancelAnimationFrame(scrollFrame); scrollFrame = 0;
        // a trail whose section has left the page (the lab builds the page again on a replay) stops listening, so it never moves the page under the new one
        if (root.isConnected) wasOnPage = true; else { if (wasOnPage) scroller.removeEventListener('scroll', onScroll); return; }
        if (released || navigated) return;   // (`over`: handed over to the page; `cardZoom`: gone to a card's page)
        if (over) { holdLength(); fitGrid(); }
        const r = root.getBoundingClientRect(), zoom = r.width / (root.offsetWidth || 1) || 1;
        const top = scroller === window ? 0 : (scroller as HTMLElement).getBoundingClientRect().top;
        const scrolled = over ? Math.max(0, (scroller === window ? window.scrollY : (scroller as HTMLElement).scrollTop) / zoom) : Math.max(0, (top - r.top) / zoom);
        root.style.setProperty('--trail-lift', px(Math.min(scrolled, pinAt) * SCROLL.drift));
        root.style.setProperty('--trail-dim', String(pinAt ? Math.max(0, 1 - scrolled / (pinAt * SCROLL.dim)) : 1));

        layout(scrolled);
        scrolledAway = scrolled > SCROLL.off;   // the trail stops once the page has scrolled down, and starts again back at the top
        root.toggleAttribute('data-trail-scrolled', scrolledAway);   // (and the first bento's cards stop answering the pointer)
        if (scrolledAway) pointer = null;
    };
    const onScroll = (): void => placeScene();
    // (a window resize and the first placing wait for the next frame, once the page is laid out)
    const placeSoon = (): void => { if (!scrollFrame) scrollFrame = requestAnimationFrame(placeScene); };
    if (scroll) { scroller.addEventListener('scroll', onScroll, { passive: true }); placeSoon(); relayout = placeSoon; }
    if (over) window.addEventListener('resize', fitGrid);

    // `introSweep`: the circle the trail draws by itself as the page opens, a point a frame round the middle of the window, fed to the trail as a pointer would be
    let sweepFrame = 0, sweepTimer = 0, sweptAt = -Infinity;
    const startSweep = (): void => {
      if (!introSweep || ctx.reducedMotion()) return;
      sweptAt = performance.now();
      cancelAnimationFrame(sweepFrame); window.clearTimeout(sweepTimer);
      sweepTimer = window.setTimeout(() => {
        const begin = performance.now(), rate = ctx.playbackRate();
        const W = space.offsetWidth, cx = W / 2, cy = viewH / 2, r = Math.min(W, viewH) * INTRO_SWEEP.radius;
        sweeping = true; pointer = null;
        const step = (now: number): void => {
          const t = Math.min(1, (now - begin) * rate / INTRO_SWEEP.duration), a = -Math.PI / 2 + t * Math.PI * 2;
          const p = { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
          if (!pointer) { trailing = { ...p }; last = { ...p }; }
          pointer = p;
          if (!frame) { previous = performance.now(); frame = requestAnimationFrame(loop); }
          if (t < 1) sweepFrame = requestAnimationFrame(step);
          else { sweeping = false; pointer = null; }
        };
        sweepFrame = requestAnimationFrame(step);
      }, INTRO_SWEEP.at / ctx.playbackRate());
    };
    startSweep();
    // a replay (a reset long after the last circle) draws it again; the reset at the end of the opening's entrance does not
    const stopSweepReset = ctx.onReset(() => { if (performance.now() - sweptAt >= INTRO_SWEEP.replay) startSweep(); });

    // `panel`: over the whole page (the page's width, the window's height, held to the window by its slot), the white panel that comes up as the page scrolls;
    // once it fills the window the page goes back to the top under it, the page's sections are let in (`lab:release-page`) and the panel fades to the dot field
    // gone light, the homepage's background. The scroll is the page's own (its held sections give it its length).
    let panelFrame = 0, stopPanel = (): void => {};
    if (panel) {
      root.setAttribute('data-trail-panel', '');
      const sheet = slabs.page, scrollerEl = scroller === window ? document.scrollingElement as HTMLElement : scroller as HTMLElement;
      const lights = root.querySelector<HTMLElement>('.page-intro-pattern__lights');
      // the window's whole width when it is wider than the page (the page sits in the middle of it), else the page's (the grid's: the menu's column too), from where the slot is
      const panelGrid = (): HTMLElement | null => root.closest<HTMLElement>('.lab-page-grid');
      const fit = (): void => {
        const grid = panelGrid(), wrap = root.parentElement;
        if (!grid || !wrap) return;
        const zoom = root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1, wrapLeft = wrap.getBoundingClientRect().left;
        const viewW = scrollerEl.clientWidth / zoom, wide = viewW > grid.offsetWidth;
        const left = ((wide ? scrollerEl.getBoundingClientRect().left : grid.getBoundingClientRect().left) - wrapLeft) / zoom, width = wide ? viewW : grid.offsetWidth;
        if (root.style.getPropertyValue('--trail-left') !== px(left)) root.style.setProperty('--trail-left', px(left));
        if (root.style.getPropertyValue('--trail-width') !== px(width)) root.style.setProperty('--trail-width', px(width));
      };
      // the page scrolls at least far enough for the panel to reach the top (its held sections may be shorter than that, in a tall window)
      const holdPanelLength = (): void => { const grid = panelGrid(), length = px(viewH - PANEL.peek + viewH + 2); if (grid && !released && grid.style.minHeight !== length) grid.style.minHeight = length; };
      fit();
      const release = (): void => {
        released = true; pointer = null;
        root.setAttribute('data-trail-released', '');
        panelGrid()?.style.removeProperty('min-height');
        // the page goes back to the top under the full panel (unseen) and is held there while the homepage comes in, so the rest of a fling (a trackpad's
        // momentum) does not carry it down the page
        scrollerEl.scrollTop = 0;
        const overflow = scrollerEl.style.overflowY;
        scrollerEl.style.overflowY = 'hidden';
        const stop = (e: Event): void => { if (!root.isConnected) { scrollerEl.removeEventListener('wheel', stop); scrollerEl.removeEventListener('touchmove', stop); return; } e.preventDefault(); };
        scrollerEl.addEventListener('wheel', stop, { passive: false });
        scrollerEl.addEventListener('touchmove', stop, { passive: false });
        unlockTimer = window.setTimeout(unlock, PANEL.settle / ctx.playbackRate());
        function unlock(): void { if (!root.isConnected) { scrollerEl.removeEventListener('wheel', stop); scrollerEl.removeEventListener('touchmove', stop); unlockNow = () => {}; return; } scrollerEl.style.overflowY = overflow === 'hidden' ? '' : overflow; scrollerEl.removeEventListener('wheel', stop); scrollerEl.removeEventListener('touchmove', stop); scrollerEl.scrollTop = 0; unlockNow = () => {}; }
        unlockNow = unlock;
        root.dispatchEvent(new CustomEvent('lab:release-page', { bubbles: true, detail: releaseDetail }));
        const rate = ctx.playbackRate();
        // the field turns light at once, under the full panel (unseen), and the panel only starts to fade once the field has been drawn light (a few frames),
        // so nothing dark ever shows through it: white to white with the dots coming through
        lights?.getAnimations().forEach(an => an.cancel());
        lights?.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'forwards' });
        const fadeSheet = (): void => { if (root.isConnected) sheet?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: PANEL.fade / rate, easing: 'ease-out', fill: 'forwards' }); };
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(fadeSheet)));
      };
      // the peek: 0 (below the window) to 1 (its top `peek` above the bottom), played once the headline and the logo are in, and again on a replay
      let peekT = 0, peekTimer = 0, peekFrame = 0, peekedAt = -Infinity, unlockTimer = 0, unlockNow = (): void => {};
      const startPeek = (): void => {
        peekedAt = performance.now(); peekT = 0;
        window.clearTimeout(peekTimer); cancelAnimationFrame(peekFrame);
        layout();
        peekTimer = window.setTimeout(() => {
          const begin = performance.now(), rate = ctx.playbackRate();
          const step = (now: number): void => {
            const t = Math.min(1, (now - begin) * rate / PANEL.peekMs);
            peekT = 1 - Math.pow(1 - t, 3);   // easing out
            layout();
            if (t < 1) peekFrame = requestAnimationFrame(step);
          };
          peekFrame = requestAnimationFrame(step);
        }, ctx.reducedMotion() ? 0 : PANEL.peekAt / ctx.playbackRate());
      };
      const stopPeekReset = ctx.onReset(() => { if (performance.now() - peekedAt >= PANEL.replay) startPeek(); });
      // it comes up with the page, PANEL.margin from the sides all the way, its bottom on the window's bottom edge (square corners there); over the last
      // PANEL.land px its bottom lifts to PANEL.margin above the edge and its bottom corners round, so it stops PANEL.margin from every edge, a card. It holds
      // there a beat (HOLD.panel, the page held still), then snaps (250ms) to the whole window, its corners square, and the homepage comes in (release)
      let arrived = false, arriveTimer = 0, stopArriveLock = (): void => {};
      const arrive = (): void => {
        arrived = true; pointer = null;
        const overflow = scrollerEl.style.overflowY;
        scrollerEl.style.overflowY = 'hidden';
        const stop = (e: Event): void => { if (!root.isConnected) { stopArriveLock(); return; } e.preventDefault(); };
        scrollerEl.addEventListener('wheel', stop, { passive: false });
        scrollerEl.addEventListener('touchmove', stop, { passive: false });
        stopArriveLock = () => { scrollerEl.removeEventListener('wheel', stop); scrollerEl.removeEventListener('touchmove', stop); if (!root.isConnected) return; scrollerEl.style.overflowY = overflow === 'hidden' ? '' : overflow; stopArriveLock = () => {}; };
        const rate = ctx.playbackRate(), W = root.offsetWidth, m = PANEL.margin;
        arriveTimer = window.setTimeout(() => {
          if (!root.isConnected || !sheet) return;
          const snap = (msOf('duration.250', ctx.raw) || 250) / rate, snapEasing = easingOf('easing.productive-standard', ctx.raw);
          const grow = sheet.animate([
            { left: px(m), top: px(m), width: px(W - 2 * m), height: px(viewH - 2 * m), borderRadius: px(PANEL.radius) },
            { left: '0px', top: '0px', width: px(W), height: px(viewH), borderRadius: '0px' },
          ], { duration: snap, easing: snapEasing, fill: 'forwards' });
          void grow.finished.then(() => { if (!root.isConnected) return; Object.assign(sheet.style, { left: '0px', top: '0px', width: px(W), height: px(viewH), borderRadius: '0px' }); grow.cancel(); stopArriveLock(); release(); }).catch(() => {});
        }, HOLD.panel / rate);
      };
      function layout(): void {
        panelFrame = 0;
        if (released || arrived || !sheet || !root.isConnected) return;   // (a trail whose section has left the page, after a replay, does nothing)
        fit(); holdPanelLength();
        const zoom = root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1;
        const scrolled = Math.max(0, scrollerEl.scrollTop / zoom), W = root.offsetWidth, m = PANEL.margin;
        const top = Math.max(m, viewH - PANEL.peek * peekT - scrolled);
        const landing = Math.min(1, Math.max(0, 1 - (top - m) / PANEL.land)), bottom = m * landing, rb = PANEL.radius * landing;
        Object.assign(sheet.style, { left: px(m), top: px(top), width: px(W - 2 * m), height: px(viewH - top - bottom), borderRadius: `${px(PANEL.radius)} ${px(PANEL.radius)} ${px(rb)} ${px(rb)}` });
        root.style.setProperty('--trail-lift', px(PANEL.lift * Math.min(1, scrolled / PANEL.dim)));   // (up PANEL.lift px at most, as they fade)
        root.style.setProperty('--trail-dim', String(Math.max(0, 1 - scrolled / PANEL.dim)));
        scrolledAway = scrolled > SCROLL.off;
        if (scrolledAway) pointer = null;
        if (top <= m && peekT >= 1) arrive();
      }
      const onPanelScroll = (): void => { if (!panelFrame) panelFrame = requestAnimationFrame(layout); };
      // a click on the panel glides the page to where it lands, so it comes up exactly as it does with the scroll (and then holds, snaps and lets the page in)
      const onPanelClick = (): void => {
        if (arrived || released || peekT < 1) return;
        const zoom = root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1;
        scrollerEl.scrollTo({ top: (viewH - PANEL.peek - PANEL.margin + 2) * zoom, behavior: ctx.reducedMotion() ? 'auto' : 'smooth' });
      };
      sheet?.addEventListener('click', onPanelClick);
      scrollerEl.addEventListener('scroll', onPanelScroll, { passive: true });
      relayout = onPanelScroll;
      window.addEventListener('resize', fit);
      startPeek();
      stopPanel = () => { sheet?.removeEventListener('click', onPanelClick); window.clearTimeout(arriveTimer); stopArriveLock(); arrived = false; panelGrid()?.style.removeProperty('min-height'); window.clearTimeout(unlockTimer); unlockNow(); stopPeekReset(); window.clearTimeout(peekTimer); cancelAnimationFrame(peekFrame); scrollerEl.removeEventListener('scroll', onPanelScroll); window.removeEventListener('resize', fit); cancelAnimationFrame(panelFrame); root.removeAttribute('data-trail-panel'); root.removeAttribute('data-trail-released'); sheet?.getAnimations().forEach(an => an.cancel()); };
    }

    // back to the start: nothing docked or held
    const clear = (): void => {
      for (const el of [...tiles, ...features, ...pictures, ...patterns]) {
        el.getAnimations().forEach(a => a.cancel());
        (el.firstElementChild as HTMLElement | null)?.getAnimations().forEach(a => a.cancel());
        for (const prop of ['z-index', 'transform', 'width', 'height', 'opacity']) el.style.removeProperty(prop);
      }
      docked = []; recent = []; complete = false; busy.clear(); played = 0; featured = 0; landed = 0; generation++;
      cardsIn = 0; picturesIn = 0; cardsDoneAt = Infinity;
      features.forEach(f => f.removeAttribute('data-docked'));
    };
    const stopReset = ctx.onReset(clear);

    // every frame while the pointer is about: the follower closes on the pointer, and a tile is shown for every `spacing` px the pointer has travelled
    const loop = (time: number): void => {
      frame = 0;
      if (!pointer) return;
      const dt = Math.min(4, (time - previous) / (1000 / 60));
      previous = time;
      const follow = 1 - Math.pow(1 - lag, dt);
      trailing = { x: trailing.x + (pointer.x - trailing.x) * follow, y: trailing.y + (pointer.y - trailing.y) * follow };
      let dx = pointer.x - last.x, dy = pointer.y - last.y, distance = Math.hypot(dx, dy), shown = 0;
      while (distance >= spacing && shown < MAX_PER_FRAME) {
        last = { x: last.x + (dx / distance) * spacing, y: last.y + (dy / distance) * spacing };
        show(last);
        shown++;
        dx = pointer.x - last.x; dy = pointer.y - last.y; distance = Math.hypot(dx, dy);
      }
      if (distance >= spacing) last = { ...pointer };
      const settled = Math.hypot(pointer.x - trailing.x, pointer.y - trailing.y) < 0.5;
      if (!settled) frame = requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', onMove);
    document.documentElement.addEventListener('pointerleave', reset);
    window.addEventListener('pointerdown', reset);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', reset);
      window.removeEventListener('pointerdown', reset);
      cancelAnimationFrame(frame);
      stopReset();
      stopSweepReset(); cancelAnimationFrame(sweepFrame); window.clearTimeout(sweepTimer); sweeping = false;
      stopPanel();
      resizeWatch.disconnect(); probe.remove();
      clear();
      root.removeAttribute('data-trail-motion');
      root.removeAttribute('data-trail-bloom');
      root.style.removeProperty('height');
      if (scroll) { scroller.removeEventListener('scroll', onScroll); cancelAnimationFrame(scrollFrame); for (const v of ['--trail-lift', '--trail-dim']) root.style.removeProperty(v); }
      zoomOff.forEach(off => off()); stopZoomLock(); window.clearTimeout(zoomTimer); navigated = false; root.removeAttribute('data-trail-navigated');
      for (const el of zoomCards) { el.getAnimations({ subtree: true }).forEach(an => an.cancel()); el.style.removeProperty('z-index'); }
      if (over) { window.clearTimeout(unlockTimer); window.clearTimeout(releaseTimer); unlockNow(); window.removeEventListener('resize', fitGrid); gridEl()?.style.removeProperty('min-height'); slabs.pattern3?.getAnimations().forEach(an => an.cancel()); lightsAnim?.cancel(); root.removeAttribute('data-trail-over'); root.removeAttribute('data-trail-released'); }

      root.removeAttribute('data-trail-scroll');
      root.removeAttribute('data-trail-full');
      root.removeAttribute('data-trail-accent-end');
      root.removeAttribute('data-trail-card-zoom');
      root.removeAttribute('data-trail-card-scroll');
      root.removeAttribute('data-trail-scrolled');
      unscrambled.forEach(el => el.setAttribute('data-scramble', ''));
    };
  },

  describe(settings) {
    const { tile, spacing = 80, lag = 0.1, feature, every = 10, bloom } = settings as unknown as Settings;
    const bloomLine = {
      open: ' Each section card then opens into a small bento (its pattern from the gap below it, its big picture from the gap beside it, 560ms expressive-standard, 8px apart), holds and closes back.',
      assemble: ' Each section card then gathers the last two tiles into a small bento beside it (the big picture and the pattern, 560ms expressive-standard), holds, and they go together.',
      dock: ' Each section card then moves to the bento along the bottom of the window, a column each (the columns there narrow to make room, its picture opens from the gap under it); once all are docked the trail stops.',
      bento: ' Each of these is instead the next piece of a bento laid out as the v15 homepage bento, under the headline (Machine Learning\'s card and its picture, the picture over Trading and Trading\'s card, Technology\'s card and its picture): it jumps down in an arc into its cell and lands with a small squash; once all six are in the trail stops.',
    }[bloom ?? 'none' as never] ?? '';
    const featureLine = feature ? ` Every ${every}th is instead the next feature (\`data-motion="${feature}"\`, in order), held at full size until ${FEATURE_OUT_AT_MS}ms.` : '';
    return {
      heading: 'Pointer trail',
      summary: `As the pointer moves over it, a tile (${tile}) appears every ${spacing}px along its path: it grows in as it catches up with the pointer, its picture zooming in from bright, then shrinks and fades.${feature ? ` Every ${every}th is one of the section cards, in turn, which stays a little longer.` : ''}${bloomLine}`,
      led: [],
      event: 'pointer-trail',
      on: 'the pointer moving over the component',
      means: `every ${spacing}px of the pointer's travel`,
      what: `shows the next \`data-motion="${tile}"\` (in turn, each on top) on the pointer's path: scale 0 to 1 while it moves to its place from behind (a follower closing ${lag} of the gap a frame), its content scale 2.8 to 1 and brightness 250% to 100% (${IN_MS}ms, ease out); at ${OUT_AT_MS}ms scale to 0.2 and opacity to 0 (${OUT_MS}ms, stronger ease out). Reduced motion: a fade in place.${featureLine}${bloomLine} (Reduced motion: no bloom.)`,
    };
  },

  exportCode() {
    return [
      '// pointer-trail: a tile every t.spacing px along the pointer\'s path (Codrops Motion Trail Animations, demo 2)',
      'const tiles = [...el.querySelectorAll(\'[data-motion="\' + t.tile + \'"]\')];',
      'const features = t.feature ? [...el.querySelectorAll(\'[data-motion="\' + t.feature + \'"]\')] : [];   // the section cards, one every t.every tiles, in turn',
      'const spacing = t.spacing ?? 80, lag = t.lag ?? 0.1, every = t.every ?? 10;',
      'let pointer = null, trailing, last, count = 0, played = 0, featured = 0, z = 1;',
      'const local = e => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };',
      'const at = (p, s) => "translate(" + p.x + "px, " + p.y + "px) translate(-50%, -50%) scale(" + s + ")";',
      'const show = to => {',
      '  const feature = features.length > 0 && ++played % every === 0;',
      '  const tile = feature ? features[featured++ % features.length] : tiles[count++ % tiles.length], inner = tile.firstElementChild;',
      '  const outAt = feature ? 1400 : 450, total = outAt + 400;   // a feature is held at full size longer',
      '  const from = { x: to.x - (pointer.x - trailing.x), y: to.y - (pointer.y - trailing.y) };',
      '  tile.style.zIndex = ++z;',
      '  tile.animate([{ opacity: 1, transform: at(from, 0), easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)" }, { opacity: 1, transform: at(to, 1), offset: 400 / total }, { opacity: 1, transform: at(to, 1), offset: outAt / total, easing: "cubic-bezier(0.215, 0.61, 0.355, 1)" }, { opacity: 0, transform: at(to, 0.2) }], { duration: total });',
      '  inner.animate([{ transform: "scale(2.8)", filter: "brightness(2.5)" }, { transform: "scale(1)", filter: "brightness(1)" }], { duration: 400, easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)" });',
      '};',
      'const loop = () => {',
      '  if (!pointer) return;',
      '  trailing = { x: trailing.x + (pointer.x - trailing.x) * lag, y: trailing.y + (pointer.y - trailing.y) * lag };',
      '  let dx = pointer.x - last.x, dy = pointer.y - last.y, d = Math.hypot(dx, dy), n = 0;',
      '  while (d >= spacing && n++ < 4) { last = { x: last.x + dx / d * spacing, y: last.y + dy / d * spacing }; show(last); dx = pointer.x - last.x; dy = pointer.y - last.y; d = Math.hypot(dx, dy); }',
      '  requestAnimationFrame(loop);',
      '};',
      'el.addEventListener("pointermove", e => { const p = local(e); if (!pointer) { trailing = { ...p }; last = { ...p }; requestAnimationFrame(loop); } pointer = p; });',
      'el.addEventListener("pointerleave", () => { pointer = null; });',
      '// a section card\'s bloom (t.bloom: open, assemble or dock) is not written here yet: see triggers/pointer-trail.ts in the lab for how it moves',
    ];
  },
};

export default trigger;
