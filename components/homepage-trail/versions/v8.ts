import type { MotionVersion } from '../../../lab/lib/types.js';
import { forkVersion } from '../../../lab/lib/version-meta.js';
import { v6 } from './v6.js';

// v8: v6 without the headline's scramble: the opening, the trail, the scroll and the end as v6, but the headline comes in with the card entrance preset alone,
// its text as it is from the start.
const base = forkVersion(v6, 'v8', 'v6 without the headline scramble');
const { 'headline-line-1': _line1, 'headline-line-2': _line2, ...layers } = v6.layers!;
export const v8: MotionVersion = { ...base, layers };

export default v8;
