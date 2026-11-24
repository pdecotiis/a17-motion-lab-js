import type { MotionVersion } from '../../../lab/lib/types.js';
import path from '../path.json';

// The homepage opening as a curve gallery, after the Codrops Curve Gallery: a 3D scene in which the camera flies along a closed curve (../path.json, points in
// Blender units: our own figure-eight, the simple one from before the Blender path ideas) through 500 small pattern tiles (square) and photos (1:1, 2:3 or 16:9) over the dark dot field; the
// ones the camera nears grow, up to 14 times, and the far ones are faint and come in as it nears them. Scrolling through six windows takes the camera once
// round the loop, eased, while the stage holds still (the `curve-gallery` trigger in triggers/curve-gallery.ts). The flight is in three parts, Machine Learning,
// Trading and Technology, each with its own pattern tiles (in the markup) in its theme's colours (1, 2, 3), the photos in all three. A card for each part
// (card routing, the theme's primary colour) sits in three columns across the bottom, filling the width inside 32px margins, 8px apart: all three come in
// with the card preset as the scene opens, one after another (120ms apart), and stay as the page scrolls (`allCards`). They hover and press with the card
// preset, and a click on one takes the camera along the path to the start of its part, forward or back. The opening is the other homepage versions': the full
// logo alone in the middle, then the headline line by line with the logo top left, then the scene and its cards together as the headline goes (2750ms).
// The planes of a part are a little spread out (LATERAL, DEPTH in the trigger).
const STILL = { model: 'tween' as const, duration: 'duration.220', easing: 'easing.productive-standard' };

export const v1: MotionVersion = {
  id: 'v1',
  label: '3D curve gallery',
  model: { model: 'tween', duration: 'duration.100', easing: 'easing.productive-entrance' },
  keyframes: [{ opacity: '{opacity.100}', offset: 0 }, { opacity: '{opacity.100}', offset: 1 }],
  // the opening, as the homepage trail's: the full logo alone for a beat (in with a fade, a rise and a scale, out moving up), then the headline line by line
  // with the text preset and the logo top left with it (1080ms); the scene and its cards come at 2750ms, as the headline goes (the trigger's `opening`)
  layers: {
    intro: {
      model: { model: 'tween', duration: 'duration.1200', easing: 'easing.linear' },
      keyframes: [
        { opacity: '{opacity.0}', transform: 'translateY({distance.16}) scale({scale.95})', offset: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        { opacity: '{opacity.100}', transform: 'translateY(0px) scale(1)', offset: 0.467 },
        { opacity: '{opacity.100}', transform: 'translateY(0px) scale(1)', offset: 0.792, easing: 'cubic-bezier(0.4, 0, 1, 1)' },
        { opacity: '{opacity.0}', transform: 'translateY(-{distance.12}) scale(1)', offset: 1 },
      ],
    },
    'headline-line': { preset: 'text', delay: 'duration.1080', stagger: 'delay.120' },
    logo: { preset: 'text', delay: 'duration.1080' },
  },
  // the section cards hover and press with the card preset (a slight darkening on hover, down to 98% and a little darker on press)
  elements: { 'section-card': 'card' },
  // the states only carry the gallery; the resting one is 'dark' because the dot field draws its dark palette while the component is in a state of that name
  interaction: {
    initial: 'dark',
    states: { dark: {}, flying: {} },
    transitions: { dark: STILL, flying: STILL },
    triggers: [{
      on: 'curve-gallery', canvas: 'gallery', tile: 'tile', path, count: 500, length: 6, smooth: 0.06,
      section: 'section-card', sections: ['Machine Learning', 'Trading', 'Technology'], preset: 'card', exit: 'easing.productive-exit', allCards: true, opening: 'duration.2750', headline: 'headline',
    }],
  },
  lineage: 'new: the homepage opening as a curve gallery, after the Codrops Curve Gallery (2026-11-19)',
};

export default v1;
