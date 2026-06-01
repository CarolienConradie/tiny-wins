import { XPLevel } from '../types';

/**
 * Ten XP tiers. XP == totalPoints (same currency, different label).
 * Each level has a nature-growth title that fits the calm TinyWins tone.
 */
export const XP_LEVELS: XPLevel[] = [
  { level: 1,  title: 'Sprout',       emoji: '🌱', minXP: 0,    nextXP: 100  },
  { level: 2,  title: 'Seedling',     emoji: '🪴', minXP: 100,  nextXP: 250  },
  { level: 3,  title: 'Budding',      emoji: '🌿', minXP: 250,  nextXP: 500  },
  { level: 4,  title: 'Blooming',     emoji: '🌸', minXP: 500,  nextXP: 900  },
  { level: 5,  title: 'Flourishing',  emoji: '🌺', minXP: 900,  nextXP: 1400 },
  { level: 6,  title: 'Thriving',     emoji: '🌳', minXP: 1400, nextXP: 2100 },
  { level: 7,  title: 'Radiant',      emoji: '☀️', minXP: 2100, nextXP: 3000 },
  { level: 8,  title: 'Luminous',     emoji: '✨', minXP: 3000, nextXP: 4200 },
  { level: 9,  title: 'Transcendent', emoji: '🌙', minXP: 4200, nextXP: 6000 },
  { level: 10, title: 'Eternal',      emoji: '🌟', minXP: 6000, nextXP: undefined },
];

export const MAX_LEVEL = 10;
