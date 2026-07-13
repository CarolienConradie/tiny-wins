import { getLevelForXP, getXPProgress } from './xpService';

describe('getLevelForXP', () => {
  it('returns level 1 for 0 XP', () => {
    expect(getLevelForXP(0).level).toBe(1);
  });

  it('returns level 2 at 100 XP', () => {
    expect(getLevelForXP(100).level).toBe(2);
  });

  it('returns level 3 at 250 XP', () => {
    expect(getLevelForXP(250).level).toBe(3);
  });

  it('returns level 10 (max) for 6000+ XP', () => {
    expect(getLevelForXP(6000).level).toBe(10);
    expect(getLevelForXP(9999).level).toBe(10);
  });
});

describe('getXPProgress', () => {
  it('returns correct progress at 0 XP', () => {
    const p = getXPProgress(0);
    expect(p.level.level).toBe(1);
    expect(p.levelXP).toBe(0);
    expect(p.rangeXP).toBe(100);
    expect(p.fraction).toBe(0);
    expect(p.isMaxLevel).toBe(false);
  });

  it('returns correct progress midway through a level', () => {
    const p = getXPProgress(150);
    expect(p.level.level).toBe(2);
    expect(p.levelXP).toBe(50);
    expect(p.rangeXP).toBe(150);
    expect(p.fraction).toBeCloseTo(50 / 150);
  });

  it('returns capped fraction at max level', () => {
    const p = getXPProgress(7000);
    expect(p.isMaxLevel).toBe(true);
    expect(p.fraction).toBe(1);
  });
});
