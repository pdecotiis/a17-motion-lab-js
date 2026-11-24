import { describe, it, expect } from 'vitest';
import { validateMotionVersion } from '../../lab/lib/motion-models.js';
import { v1, versions } from '../../components/homepage-curve/motion.js';
import { validateVersionMeta } from '../../lab/lib/version-meta.js';
import path from '../../components/homepage-curve/path.json';

describe('Homepage curve motion versions', () => {
  it('has valid version metadata', () => {
    expect(() => validateVersionMeta(versions)).not.toThrow();
  });

  describe('v1 (3D curve gallery)', () => {
    it('validates with no structural keyframe properties', () => {
      expect(() => validateMotionVersion(v1)).not.toThrow();
    });

    it('flies through 500 tiles along the component\'s path over six windows of scroll, and rests dark for the dot field', () => {
      expect(v1.interaction?.triggers).toEqual([{
        on: 'curve-gallery', canvas: 'gallery', tile: 'tile', path, count: 500, length: 6, smooth: 0.06,
        section: 'section-card', sections: ['Machine Learning', 'Trading', 'Technology'], preset: 'card', exit: 'easing.productive-exit', allCards: true, opening: 'duration.2750', headline: 'headline',
      }]);
      expect(v1.interaction?.initial).toBe('dark');
    });

    it('gives the section cards the card preset\'s hover and press', () => {
      expect(v1.elements).toEqual({ 'section-card': 'card' });
    });

    it('has a path in the Blender export format: [x, y, z] points', () => {
      expect(path.length).toBeGreaterThanOrEqual(4);
      expect(path.every(p => p.length === 3 && p.every(n => typeof n === 'number'))).toBe(true);
    });
  });
});
