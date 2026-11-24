import type { MotionVersion } from '../../../lab/lib/types.js';
import { forkVersion } from '../../../lab/lib/version-meta.js';
import { v6 } from './v6.js';

// v8: v6 without the headline's scramble: the opening, the trail, the scroll and the end as v6, but the headline comes in with the card entrance preset alone,
// its text as it is from the start.
const base = forkVersion(v6, 'v8', 'v6 without scramble');
// (the headline as a whole with the card preset, as v6 had it before its lines came in one by one)
const { 'headline-line': _lines, ...layers } = v6.layers!;
export const v8: MotionVersion = {
  ...base,
  layers: { ...layers, headline: { preset: 'card', delay: 'duration.2450' } },
  // (v6's trigger as it was before v6 led into the homepage: it holds no page)
  interaction: { ...v6.interaction!, triggers: [{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, shapes: true, scroll: true, introSweep: true, outScale: 0.95, timing: 'card', shuffle: true }] },
};

export default v8;
