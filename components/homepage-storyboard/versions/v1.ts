import type { MotionVersion } from '../../../lab/lib/types.js';

// The homepage opening, from the "Jane Street — Homepage" Figma frames: four columns of cards and pictures on a dark stage (the site's interactive dot field).
// 1. As the page opens, the columns rise 400px into place (the frames' first two), left to right 0, 40, 70 and 120ms apart, over 1200ms (expressive entrance),
//    and every tile plays the card entrance preset as they do: the top tile of each column first, 40ms apart left to right, then each row down 120ms later.
// 2. As you scroll, the stage holds still while all four columns move up together, 2 and 4 a little faster, so all four bottoms meet the bottom of the window.
//    (the `scroll-columns` trigger in triggers/scroll-columns.ts, scrubbed by the scroll).
// 3. Halfway through, the page goes from dark to light, quickly (300ms, productive standard: the dot field's background and dots), and back if you scroll up.
// Every tile hovers and presses (the card preset's element states).
// 4. Then the stage lets go and all four columns scroll away together, over an empty space where the homepage will go, with the dot field still behind.
const RISE = { model: 'tween' as const, duration: 'duration.1200', easing: 'easing.expressive-entrance' };
const rise = [
  { transform: 'translateY(400px)', offset: 0 },
  { transform: 'translateY(0px)', offset: 1 },
];
const STILL = { model: 'tween' as const, duration: 'duration.220', easing: 'easing.productive-standard' };

export const v1: MotionVersion = {
  id: 'v1',
  label: 'Opening: the columns rise in with the cards staggered, then move up together as you scroll; halfway, the page goes from dark to light',
  model: { model: 'tween', duration: 'duration.100', easing: 'easing.productive-entrance' },
  keyframes: [{ opacity: '{opacity.100}', offset: 0 }, { opacity: '{opacity.100}', offset: 1 }],
  layers: {
    'column-1': { model: RISE, keyframes: rise },
    'column-2': { model: { ...RISE, delay: 'delay.40' }, keyframes: rise },
    'column-3': { model: { ...RISE, delay: 'delay.70' }, keyframes: rise },
    'column-4': { model: { ...RISE, delay: 'delay.120' }, keyframes: rise },
    'tile-1': { preset: 'card', stagger: 'delay.40' },
    'tile-2': { preset: 'card', delay: 'delay.120', stagger: 'delay.40' },
    'tile-3': { preset: 'card', delay: 'duration.240', stagger: 'delay.40' },
    'tile-4': { preset: 'card', delay: 'duration.360', stagger: 'delay.40' },
  },
  // every tile (cards and pictures) hovers and presses with the card preset: a slight darkening on hover, down to 98% and a little darker on press, released
  // with the preset's own timing; each tile has a player of its own, locked while the entrance plays
  elements: { 'tile-1': 'card', 'tile-2': 'card', 'tile-3': 'card', 'tile-4': 'card' },
  // the states only carry the scroll trigger; the resting one is 'dark' because the dot field in the stage draws its dark palette while the component is in a state of that name
  interaction: {
    initial: 'dark',
    states: { dark: {}, scrolled: {} },
    transitions: { dark: STILL, scrolled: STILL },
    triggers: [{ on: 'scroll-columns', track: 'track', lights: { at: 0.5, duration: 'duration.300', easing: 'easing.productive-standard' } }],
  },
  lineage: 'new: the homepage opening from the "Jane Street — Homepage" Figma frames (2026-11-18)',
};

export default v1;
