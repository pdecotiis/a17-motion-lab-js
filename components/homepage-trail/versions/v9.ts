import type { MotionVersion } from '../../../lab/lib/types.js';
import { forkVersion } from '../../../lab/lib/version-meta.js';
import { v6 } from './v6.js';

// v9: v6's opening and trail (the full logo alone, the circle of pictures, then the headline, centred, with no scramble, and the logo top left), then a white panel peeks
// in from the bottom (the Figma storyboard, home 24622:47635 to 24622:47882): hidden at first, it rises 112px from below the window at 2900ms (560ms, easing out),
// 32px from the sides, its top corners rounded and its bottom ones square. As the page scrolls it rises with it, 32px from the sides all the way; near the top
// its bottom lifts off the window's edge and its bottom corners round, so it stops 32px from every edge, holds a beat, then snaps (250ms) to the whole window,
// its corners square; the headline and the logo lift and fade. Then the homepage comes in: the page goes back to the top under the panel and its sections, held until now, open as they do in page
// version v16 (header, nav and bento together), while the panel fades to the dot field gone light, their background. It holds the page (`holdPage`): use it in the
// page's background slot (homepage page version v20).
const base = forkVersion(v6, 'v9', 'White panel scroll');
// no scramble (the headline comes in line by line with the card preset, as v6's, its letters as they are), and no bento cards
const { 'slab-card': _cards, ...layers } = v6.layers!;
export const v9: MotionVersion = {
  ...base,
  layers: { ...layers, logo: { preset: 'text', delay: 'duration.2450' } },
  interaction: {
    ...v6.interaction!,
    triggers: [{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, shapes: true, introSweep: true, outScale: 0.95, timing: 'card', panel: true, holdPage: true, releaseFrom: 'duration.1020', scramble: false }],
  },
};

export default v9;
