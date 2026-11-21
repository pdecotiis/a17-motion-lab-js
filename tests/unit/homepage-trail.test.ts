import { describe, it, expect } from 'vitest';
import { validateMotionVersion } from '../../lab/lib/motion-models.js';
import { v1, v2, v3, v4, versions } from '../../components/homepage-trail/motion.js';
import { validateVersionMeta } from '../../lab/lib/version-meta.js';

describe('Homepage trail motion versions', () => {
  it('has valid version metadata', () => {
    expect(() => validateVersionMeta(versions)).not.toThrow();
  });

  describe('v1 (motion trail)', () => {
    it('validates with no structural keyframe properties', () => {
      expect(() => validateMotionVersion(v1)).not.toThrow();
    });

    it('shows a tile every 80px of the pointer\'s path, a section card every 10th, and rests dark for the dot field', () => {
      expect(v1.interaction?.triggers).toEqual([{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, feature: 'feature', every: 10 }]);
      expect(v1.interaction?.initial).toBe('dark');
    });
  });

  describe('v2 to v4 (the section cards bloom, in the morph bento\'s language)', () => {
    it('are forks of v1, the same trail with one bloom each: open, assemble, dock', () => {
      for (const [v, bloom] of [[v2, 'open'], [v3, 'assemble'], [v4, 'dock']] as const) {
        expect(() => validateMotionVersion(v)).not.toThrow();
        expect(v.forkedFrom).toBe('v1');
        expect(v.interaction?.triggers).toEqual([{ on: 'pointer-trail', tile: 'tile', spacing: 80, lag: 0.1, feature: 'feature', every: 10, bloom }]);
      }
    });
  });
});
