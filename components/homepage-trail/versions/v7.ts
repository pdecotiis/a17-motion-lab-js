import type { MotionVersion } from '../../../lab/lib/types.js';
import { forkVersion } from '../../../lab/lib/version-meta.js';
import { v1 } from './v1.js';

// v7: v6's jumping trail, and two sweeps of the pointer build a bento along the bottom of the window (the Figma frame 24575:20719). In the first sweep the three section
// cards come out of the trail in turn (one every 3rd tile) and jump down into a row along the bottom: full width, 32px from the sides, 8px apart, only their tops showing,
// the rest below the window (Machine Learning orange, Trading periwinkle, Technology green). In the next sweep (a sweep ends when the pointer rests half a second) the
// three pictures (the v15 bento's) come out and drop, in front of the cards, into the gap under each, then open downward from it, as the morph bento's cells open from a gap:
// the bento, under the window, each card above its picture. The component grows by the bento's height so the page can be scrolled to it (a scroll animation comes
// later). The trail goes on after.
const base = forkVersion(v1, 'v7', 'Two sweeps: the cards drop into a row at the bottom, then the pictures open the bento below');
export const v7: MotionVersion = {
  ...base,
  interaction: {
    ...v1.interaction!,
    triggers: [{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, feature: 'feature', every: 3, motion: 'jump', bloom: 'peek', picture: 'bento-picture' }],
  },
};

export default v7;
