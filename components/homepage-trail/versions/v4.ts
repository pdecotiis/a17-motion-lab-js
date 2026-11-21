import type { MotionVersion } from '../../../lab/lib/types.js';
import { forkVersion } from '../../../lab/lib/version-meta.js';
import { v1 } from './v1.js';

// v4: v1's trail with the morph bento's language (card-routing-morph v2: cells open from a gap, one axis at a time, 8px apart, 560ms expressive-standard,
// pictures settling from 106%) brought into the section cards: each card, as it lands, moves down to a bento along the bottom of the window, a column each in order (Machine Learning,
// Trading, Technology): the columns already docked narrow to make room, the new one opening from the gap at the right, and its picture opens from the gap
// under it. Once all three are docked the trail stops: the hover has become the bento. Replay starts it over.
const base = forkVersion(v1, 'v4', 'Section cards dock into the bento along the bottom');
export const v4: MotionVersion = {
  ...base,
  interaction: {
    ...v1.interaction!,
    triggers: [{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, feature: 'feature', every: 10, bloom: 'dock' }],
  },
};

export default v4;
