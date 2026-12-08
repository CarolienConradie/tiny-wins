import { A11Y_HIT_SLOP, MIN_TOUCH_TARGET } from './a11y';

describe('accessibility touch targets', () => {
  it('uses at least 44 logical pixels', () => {
    expect(MIN_TOUCH_TARGET).toBeGreaterThanOrEqual(44);
  });

  it('expands small controls with symmetric vertical hit slop', () => {
    expect(A11Y_HIT_SLOP.top).toBe(A11Y_HIT_SLOP.bottom);
    expect(A11Y_HIT_SLOP.top).toBeGreaterThanOrEqual(4);
    expect(A11Y_HIT_SLOP.left).toBe(A11Y_HIT_SLOP.right);
    expect(A11Y_HIT_SLOP.left).toBeGreaterThanOrEqual(4);
  });
});
