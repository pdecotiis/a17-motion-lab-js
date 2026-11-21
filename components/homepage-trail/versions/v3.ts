import type { MotionVersion } from '../../../lab/lib/types.js';
import { forkVersion } from '../../../lab/lib/version-meta.js';
import { v1 } from './v1.js';

// v3: v1's trail with the morph bento's language (card-routing-morph v2: cells open from a gap, one axis at a time, 8px apart, 560ms expressive-standard,
// pictures settling from 106%) brought into the section cards: as each card lands, the trail's last two pictures stop where they are and move into a small bento beside it (the big
// picture and the pattern cell), hold about a second, and the three go together, shrinking away like tiles.
const base = forkVersion(v1, 'v3', 'The trail assembles into a bento around each section card');
export const v3: MotionVersion = {
  ...base,
  interaction: {
    ...v1.interaction!,
    triggers: [{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, feature: 'feature', every: 10, bloom: 'assemble' }],
  },
};

export default v3;
