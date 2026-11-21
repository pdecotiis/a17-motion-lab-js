import type { MotionVersion } from '../../../lab/lib/types.js';
import { forkVersion } from '../../../lab/lib/version-meta.js';
import { v1 } from './v1.js';

// v2: v1's trail with the morph bento's language (card-routing-morph v2: cells open from a gap, one axis at a time, 8px apart, 560ms expressive-standard,
// pictures settling from 106%) brought into the section cards: each card, as it lands, opens into a small bento where it is: it shortens to the top of its column while its section's
// pattern opens from the gap below it and its big picture from the gap beside it (the side with room); it holds about a second, then closes back into the card,
// which shrinks away like a tile.
const base = forkVersion(v1, 'v2', 'Section cards open into a small bento');
export const v2: MotionVersion = {
  ...base,
  interaction: {
    ...v1.interaction!,
    triggers: [{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, feature: 'feature', every: 10, bloom: 'open' }],
  },
};

export default v2;
