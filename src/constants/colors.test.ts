import { CategoryColors, CategoryLightColors, Colors } from './colors';

const luminance = (hex: string): number => {
  const parts = hex.replace('#', '').match(/../g) ?? [];
  if (parts.length !== 3) throw new Error(`Invalid hex color: ${hex}`);
  const channels = parts
    .map((value) => parseInt(value, 16) / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
};

const contrast = (foreground: string, background: string): number => {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
};

describe('color contrast', () => {
  it.each([
    ['secondary text', Colors.textSecondary, Colors.background],
    ['white on primary', Colors.white, Colors.primary],
    ['streak', Colors.streak, Colors.streakLight],
    ['xp', Colors.xp, Colors.xpLight],
    ['insight', Colors.insight, Colors.insightSurface],
  ])('%s meets WCAG AA', (_label, foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.keys(CategoryColors))('%s category pill meets WCAG AA', (category) => {
    expect(contrast(Colors.white, CategoryColors[category])).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(CategoryColors[category], CategoryLightColors[category]),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
