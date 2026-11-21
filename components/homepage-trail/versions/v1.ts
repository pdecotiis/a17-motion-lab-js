import type { MotionVersion } from '../../../lab/lib/types.js';

// The homepage opening as a motion trail, after Codrops' Motion Trail Animations (demo 2, "Innerscape"): the site's interactive dot field fills the window
// (dark), and as the pointer moves over it, the pictures and patterns appear along its path, one every 80px, each growing in as it catches up with
// the pointer while its picture zooms in from bright, then shrinking and fading (the `pointer-trail` trigger in triggers/pointer-trail.ts). Every 10th is
// instead a section card (no arrow), in turn: Machine Learning, Trading, Technology, each in its section's primary colour, held a moment longer so it is
// read. The logo is top left.
const STILL = { model: 'tween' as const, duration: 'duration.220', easing: 'easing.productive-standard' };

export const v1: MotionVersion = {
  id: 'v1',
  label: 'Motion trail: cards and pictures follow the pointer over the dark pattern',
  model: { model: 'tween', duration: 'duration.100', easing: 'easing.productive-entrance' },
  keyframes: [{ opacity: '{opacity.100}', offset: 0 }, { opacity: '{opacity.100}', offset: 1 }],
  // the states only carry the trail; the resting one is 'dark' because the dot field draws its dark palette while the component is in a state of that name
  interaction: {
    initial: 'dark',
    states: { dark: {}, trailing: {} },
    transitions: { dark: STILL, trailing: STILL },
    triggers: [{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, feature: 'feature', every: 10 }],
  },
  lineage: 'new: the homepage opening as a motion trail, after Codrops Motion Trail Animations demo 2 (2026-11-19)',
};

export default v1;
