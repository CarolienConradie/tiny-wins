import { SPLASH_FADE_MS, SPLASH_SAFETY_MS, SPLASH_TOTAL_MS, SPLASH_VISIBLE_MS } from './timing';

describe('splash timing', () => {
  it('finishes within one second', () => {
    expect(SPLASH_TOTAL_MS).toBeLessThanOrEqual(1000);
  });

  it('fires the fade before the safety timer', () => {
    expect(SPLASH_VISIBLE_MS).toBeGreaterThan(0);
    expect(SPLASH_FADE_MS).toBeGreaterThan(0);
    expect(SPLASH_TOTAL_MS).toBe(SPLASH_VISIBLE_MS + SPLASH_FADE_MS);
    expect(SPLASH_SAFETY_MS).toBeGreaterThan(SPLASH_TOTAL_MS);
    expect(SPLASH_SAFETY_MS).toBeLessThanOrEqual(SPLASH_TOTAL_MS + 200);
  });
});
