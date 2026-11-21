import { describe, it, expect } from 'vitest';
import { validateMotionVersion, stepsOf } from '../../lab/lib/motion-models.js';
import { v1, versions } from '../../components/homepage-storyboard/motion.js';
import { validateVersionMeta } from '../../lab/lib/version-meta.js';

describe('Homepage storyboard motion versions', () => {
  it('has valid version metadata', () => {
    expect(() => validateVersionMeta(versions)).not.toThrow();
  });

  describe('v1 (opening: columns rise in, then move with the scroll)', () => {
    it('validates with no structural keyframe properties', () => {
      expect(() => validateMotionVersion(v1)).not.toThrow();
    });

    it('rises the four columns in, left to right, with every tile playing the card preset', () => {
      const names = stepsOf(v1).map(s => s.name);
      expect(names.slice(0, 5)).toEqual([null, 'column-1', 'column-2', 'column-3', 'column-4']);
      expect(new Set(names.slice(5))).toEqual(new Set(['tile-1', 'tile-2', 'tile-3', 'tile-4']));
      expect(stepsOf(v1).filter(s => s.name?.startsWith('tile-')).every(s => s.preset === 'card')).toBe(true);
    });

    it('gives every tile the card preset\'s hover and press', () => {
      expect(v1.elements).toEqual({ 'tile-1': 'card', 'tile-2': 'card', 'tile-3': 'card', 'tile-4': 'card' });
    });

    it('rests in the dark state, so the dot field in the stage draws its dark palette', () => {
      expect(v1.interaction?.initial).toBe('dark');
    });

    it('moves the columns with the scroll-columns trigger, turns the lights on halfway, and plays as the page opens', () => {
      expect(v1.interaction?.triggers).toEqual([{ on: 'scroll-columns', track: 'track', lights: { at: 0.5, duration: 'duration.300', easing: 'easing.productive-standard' } }]);
      expect(v1.trigger).toBeUndefined();
    });
  });
});
