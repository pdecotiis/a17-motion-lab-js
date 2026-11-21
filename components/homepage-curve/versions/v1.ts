import type { MotionVersion } from '../../../lab/lib/types.js';
import path from '../path.json';

// The homepage opening as a curve gallery, after the Codrops Curve Gallery: a 3D scene in which the camera flies along a closed curve (../path.json, points in
// Blender units: our own figure-eight, flattened (60% as tall, 40% of the depth) so the camera turns and bobs less) through 500 small pattern tiles (square) and photos (1:1, 2:3 or 16:9) over the dark dot field; the
// ones the camera nears grow, up to 14 times, and the far ones are faint and come in as it nears them. Scrolling through six windows takes the camera once
// round the loop, eased, while the stage holds still (the `curve-gallery` trigger in triggers/curve-gallery.ts). The flight is in three parts, Machine Learning,
// Trading and Technology, each with its own pattern tiles (in the markup) in its theme's colours (1, 2, 3), the photos in all three. A card for each part
// (card routing, the theme's primary colour) builds up in a row at the bottom left, 8px apart: the first comes in with the card preset as the scene opens and
// each next as the camera reaches its part, beside the ones already there; going back, they go out with the preset reversed (productive exit). They hover
// and press with the card preset. The logo is top left.
const STILL = { model: 'tween' as const, duration: 'duration.220', easing: 'easing.productive-standard' };

export const v1: MotionVersion = {
  id: 'v1',
  label: 'Curve gallery: a 3D flight along a closed curve through the cards and pictures as you scroll',
  model: { model: 'tween', duration: 'duration.100', easing: 'easing.productive-entrance' },
  keyframes: [{ opacity: '{opacity.100}', offset: 0 }, { opacity: '{opacity.100}', offset: 1 }],
  // the section cards hover and press with the card preset (a slight darkening on hover, down to 98% and a little darker on press)
  elements: { 'section-card': 'card' },
  // the states only carry the gallery; the resting one is 'dark' because the dot field draws its dark palette while the component is in a state of that name
  interaction: {
    initial: 'dark',
    states: { dark: {}, flying: {} },
    transitions: { dark: STILL, flying: STILL },
    triggers: [{
      on: 'curve-gallery', canvas: 'gallery', tile: 'tile', path, count: 500, length: 6, smooth: 0.06,
      section: 'section-card', sections: ['Machine Learning', 'Trading', 'Technology'], preset: 'card', exit: 'easing.productive-exit',
    }],
  },
  lineage: 'new: the homepage opening as a curve gallery, after the Codrops Curve Gallery (2026-11-19)',
};

export default v1;
