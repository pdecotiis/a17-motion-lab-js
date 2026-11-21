import type { MotionVersion } from '../../../lab/lib/types.js';
import { forkVersion } from '../../../lab/lib/version-meta.js';
import { v1 } from './v1.js';

// v5: v1's trail with the "jump" of the reference's second demo: each tile rises into its place from a little below, uncovered from its bottom edge up and scaling up a
// little, tilted a few degrees, then with no pause falls off the bottom of the window, faster and faster, turning as it goes. Every 2nd tile is instead the next piece of a bento laid out as the homepage bento of page version v15
// (card-routing-shuffle v12's first arrangement, its pictures and colours: Machine Learning's orange card above a picture, a picture above Trading's yellow card, Technology's
// green card above a picture; three columns 8px apart, up to 1072 x 712), which sits under the headline (moved up for it): the pieces come out column by column, and each jumps
// down in an arc into its cell, turning straight and taking the cell's size, and lands with a small squash (a card then shows its arrow, a picture settles from 106%). One sweep
// of the pointer brings the whole bento; once all six pieces are in, the trail stops. Replay starts it over.
const base = forkVersion(v1, 'v5', 'Tiles jump; one sweep fills the v15 bento under the headline');
export const v5: MotionVersion = {
  ...base,
  interaction: {
    ...v1.interaction!,
    triggers: [{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, feature: 'feature', every: 2, motion: 'jump', bloom: 'bento', picture: 'bento-picture', below: 'headline' }],
  },
};

export default v5;
