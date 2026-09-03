import { Platform } from 'react-native';

/**
 * Color palette.
 *
 * On native the values are hex literals used directly by RN's StyleSheet.
 * On web every value is a CSS `var(--tw-*)` reference — the actual light and
 * dark colors are defined in [public/index.html](public/index.html) under a
 * `:root` block plus a `:root[data-theme="dark"]` override, and the browser
 * resolves them at paint time. That lets ThemeProvider flip the whole app
 * between light and dark just by toggling `document.documentElement.dataset.theme`,
 * with zero per-screen refactor.
 *
 * Any single palette entry you add here needs a matching var pair in the HTML.
 * See [[tinywins-dark-mode-status]] for context.
 */

const isWeb = Platform.OS === 'web';
const v = (name: string, hex: string): string => (isWeb ? `var(--tw-${name})` : hex);

export const Colors = {
  background: v('background', '#FAF7F2'),
  card: v('card', '#FFFFFF'),
  cardAlt: v('card-alt', '#F4F0EB'),
  border: v('border', '#E8E2D9'),

  primary: v('primary', '#7C9A92'),
  primaryLight: v('primary-light', '#A8C5BD'),
  primaryDark: v('primary-dark', '#5A7A72'),

  accent: v('accent', '#D4A574'),
  accentLight: v('accent-light', '#E8C99A'),

  text: v('text', '#3D3A36'),
  textSecondary: v('text-secondary', '#8A8480'),
  textLight: v('text-light', '#B8B4AF'),

  success: v('success', '#8BBF9F'),
  successLight: v('success-light', '#C5E2CF'),

  streak: v('streak', '#F4A261'),
  streakLight: v('streak-light', '#FDDBB4'),

  // XP/points accent — the deeper amber used for the XP counter surfaces.
  xp: v('xp', '#B07D00'),
  xpLight: v('xp-light', '#FFF8ED'),

  // "You are here" insight surface — a soft cornflower with a matching tint.
  insight: v('insight', '#5A78BE'),
  insightSurface: v('insight-surface', '#F0F4FF'),
  insightBorder: v('insight-border', '#C7D7FF'),

  transparent: 'transparent',

  health: v('health', '#8BBF9F'),
  social: v('social', '#9BBDE0'),
  mindfulness: v('mindfulness', '#B8A9D4'),
  productivity: v('productivity', '#D4A574'),
  environment: v('environment', '#A8C5BD'),

  white: v('white', '#FFFFFF'),
  black: v('black', '#1A1816'),

  shadow: v('shadow', 'rgba(61, 58, 54, 0.08)'),
};

export const CategoryColors: Record<string, string> = {
  health: Colors.health,
  social: Colors.social,
  mindfulness: Colors.mindfulness,
  productivity: Colors.productivity,
  environment: Colors.environment,
};

export const CategoryLightColors: Record<string, string> = {
  health: v('cat-health-tint', '#E4F2EB'),
  social: v('cat-social-tint', '#E3EDF8'),
  mindfulness: v('cat-mindfulness-tint', '#EDE8F7'),
  productivity: v('cat-productivity-tint', '#F7EFE5'),
  environment: v('cat-environment-tint', '#E5F0EE'),
};
