import type { MotionVersion } from '../../../lab/lib/types.js';
import { forkVersion } from '../../../lab/lib/version-meta.js';
import { v1 } from './v1.js';

// v6: v1's trail (each picture grows in as it catches up with the pointer, its picture zooming in from bright, then shrinks and fades), with pictures and patterns
// only (no section cards) in portrait, landscape and square shapes, in turn.
// Then, as the page scrolls, the first slide of the bento builds, scrubbed by the scroll (the Figma storyboard, home 24575:20719 on): the three section cards peek
// along the bottom (full width, 32px from the sides, 8px apart) and rise with the page while the green pattern opens out of the gap between Machine Learning and
// Trading and Machine Learning widens from the start, pushing Trading and Technology narrower towards the right edge; pinned 32px in all round, the pattern goes on until they have gone off the right while
// Machine Learning's card takes its large title and text, then the photo opens down from the top of the pattern's column (Machine Learning's slide: the card on the
// left half, the photo over the pattern on the right). The dot field and the headline hold (no logo after the opening's); the headline drifts up and dims; the cards' text goes as they start to move, and Machine Learning's comes in once its card has arrived.
// Then Trading's slide comes, sideways (the storyboard, home 24575:20990 to 21013): at the left the chartreuse pattern over the hands and the plum pattern (side by side,
// half each) opens from the gap at Machine Learning's right (the middle) and pushes it to the left edge until it has gone; at the right Trading opens from the middle gap and pushes the photo and the green pattern off
// the right edge. Then Technology's (24608:21388 to 21418): at the left Technology opens from the gap between the chartreuse pattern and the hands, pushing them up
// and down until they have gone; at the right the photo over the laptop and a white card with the page's dots (side by side, half each) opens from the middle gap and pushes
// Trading off the right edge. Each slide's
// large title and text come in once its card has arrived and go as the next move starts; the cards have 48px of padding (the peeking cards' titles 24px). At the end the last card, an accent pattern (Technology's
// theme, drawn live: `accentEnd`), grows to fill the whole window, edge to edge, its pattern unchanged; once it fills it, it fades out into what follows: on a
// page it holds the page (`holdPage`) and the homepage comes in under it as in v20 (homepage page version v18); alone, the dot field gone light. In the slides,
// a click on a focus area's card zooms it to fill the window less 32px all round, holds a beat, then snaps to the whole window as it turns to the white page with its dot pattern (`cardZoom`: a page
// transition from a card, shown; the page holds there until a replay). No trail once the page has scrolled down.
// On each load the bento's colours, patterns and photos are drawn at random, the colours by the Figma themes: theme 1 for the peeking cards and Machine
// Learning's slide, theme 2 for Trading's, theme 3 for Technology's (a card keeps its colour all the way, so Trading's and Technology's take a colour their two
// themes share), and the last card takes one of the Technology slide's three
// right-hand places at random.
// The opening (the Figma storyboard, home 24608:21349 then 24575:20719): the full logo (219 x 58, about a fifth bigger than the menu's) alone in the middle of the window for a beat (900ms, then 300ms to fade), the
// one after the other: once it has gone the trail draws a circle of pictures round the middle by itself (1200ms in, over 650ms); then, once the circle has mostly
// faded (2450ms), the headline comes in line by line with the text entrance preset, the second line 120ms after the first, its real letters (no scramble), as
// v10's does; and a beat later (2750ms) the three section cards.
// The trail waits for the opening to end. Its pictures grow in and zoom on the card preset's move (300ms productive-entrance)
// and go on its move and fade (shrinking only to 95%, outScale; v1 shrinks them to 20%).
const OPENING = 'duration.1200';   // the logo's beat
// the headline once the circle of pictures has mostly faded (its last pictures go by about 2600ms), so the two hardly overlap; the cards a beat after it
const ARRIVE = 'duration.2450';
const CARDS = 'duration.2750';
const base = forkVersion(v1, 'v6', 'Trail, then bento scroll');
export const v6: MotionVersion = {
  ...base,
  layers: {
    // the logo's beat (1200ms): it comes in as the headline does, fading in, rising 16px and scaling up from 95% (560ms, expressive-entrance), holds, and goes
    // out by moving up 12px as it fades (250ms, productive-exit), before what comes after it (the circle of pictures, the headline, the cards)
    intro: {
      model: { model: 'tween', duration: OPENING, easing: 'easing.linear' },
      keyframes: [
        { opacity: '{opacity.0}', transform: 'translateY({distance.16}) scale({scale.95})', offset: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        { opacity: '{opacity.100}', transform: 'translateY(0px) scale(1)', offset: 0.467 },
        { opacity: '{opacity.100}', transform: 'translateY(0px) scale(1)', offset: 0.792, easing: 'cubic-bezier(0.4, 0, 1, 1)' },
        { opacity: '{opacity.0}', transform: 'translateY(-{distance.12}) scale(1)', offset: 1 },
      ],
    },
    // the headline line by line, as v10's (homepage v19): each line comes in with the text preset (fade 300ms, rise 16px over 560ms), the second 120ms after the
    // first, with its real letters (no scramble)
    'headline-line': { preset: 'text', delay: ARRIVE, stagger: 'delay.120' },
    'slab-card': { preset: 'card', delay: CARDS },
  },
  interaction: {
    ...v1.interaction!,
    triggers: [{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, shapes: true, scroll: true, introSweep: true, outScale: 0.95, timing: 'card', shuffle: true, holdPage: true, releaseFrom: 'duration.1020', scramble: false, accentEnd: true, cardZoom: true, cardScroll: true }],
  },
};

export default v6;
