import type { MotionVersion } from '../../../lab/lib/types.js';
import { forkVersion } from '../../../lab/lib/version-meta.js';
import { v6 } from './v6.js';

// v10: v6's bento scroll with a simpler opening: the full logo alone in the middle of the window for a beat (900ms, then 300ms to fade), then the headline, centred,
// comes in with the text preset (no scramble), holds and fades out as the three focus areas come in filling the window (from 2750ms), laid out as the v15 homepage bento (32px from the edges, 8px apart): Machine Learning's card over a tall photo, a tall
// photo over Trading's card, Technology's card over a tall photo (each card a third of its column, the homepage bento's card: its title at heading 6 (22px) and the arrow at the bottom, 24px in; the slides' titles stay large), one cell after another,
// column by column, with the card entrance preset (120ms apart). No trail, no circle of pictures. As the page scrolls the first slide forms from there
// (Machine Learning's card widens and grows down to the whole height, its photo closing into the gap, the green pattern opens between it and Trading, pushing Trading and Technology off the right edge, then the photo opens above the
// pattern), then Trading's and Technology's slides and the last card filling the window, as v6: an accent pattern (Technology's theme) that keeps its pattern as it grows; the colours by theme, the photos and the last card's place drawn
// on each load. Once the last card fills the window the homepage comes in under it as in v20 (v9's panel): the page goes back to the top, its sections, held until
// now, open as they do in page version v16, and the card fades out over it. In the slides a click on a focus area's card zooms it to fill the window and fades
// to the white page with its dot pattern, as v6. It holds the page (`holdPage`): use it in the page's background slot
// (homepage page version v19).
const base = forkVersion(v6, 'v10', 'Fullscreen bento scroll');
export const v10: MotionVersion = {
  ...base,
  layers: {
    intro: v6.layers!['intro']!,
    // the headline, as the logo goes, line by line: each line with the text entrance preset (fade 300ms, rise 16px over 560ms), from 1080ms, the second 120ms
    // after the first; the whole headline fades out (250ms, productive-exit) as the cards come in, from 2750ms; it rests hidden
    'headline-line': { preset: 'text', delay: 'duration.1080', stagger: 'delay.120' },
    headline: { model: { model: 'tween', duration: 'duration.250', easing: 'easing.productive-exit', delay: 'duration.2750' }, keyframes: [{ opacity: '{opacity.100}' }, { opacity: '{opacity.0}' }] },
    'slab-card': { preset: 'card', delay: 'duration.2750', stagger: 'delay.120' },
  },
  // the first bento's colour cards answer the pointer as the homepage bento's do: the card element preset (hover and press), on each card's face
  elements: { 'bento-card': 'card' },
  interaction: {
    ...v6.interaction!,
    triggers: [{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, scroll: true, shuffle: true, full: true, trail: false, cardTitles: true, accentEnd: true, holdPage: true, releaseFrom: 'duration.1020', scramble: false, cardZoom: true, cardScroll: true }],
  },
};

export default v10;
