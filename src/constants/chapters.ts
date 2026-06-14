import { LifeChapter } from '../types';

/**
 * Life Chapters — themed multi-day journeys.
 *
 * Starting a chapter biases the daily challenge engine toward its
 * focusCategories for the duration. An empty focusCategories array means the
 * chapter is intentionally balanced across all categories.
 */
export const LIFE_CHAPTERS: LifeChapter[] = [
  {
    id: 'mindful-reset',
    title: 'Mindful Reset',
    subtitle: '7 days of calm',
    description:
      'A gentle week to slow down. Breathwork, stillness, and small moments of presence to quiet a busy mind.',
    emoji: '🧘',
    durationDays: 7,
    focusCategories: ['mindfulness'],
    accent: '#B8A9D4',
  },
  {
    id: 'move-more',
    title: 'Move More',
    subtitle: '14 days of motion',
    description:
      'Two weeks of getting your body going — walks, stretches, and energising movement that builds a habit of moving daily.',
    emoji: '🏃',
    durationDays: 14,
    focusCategories: ['health'],
    accent: '#8BBF9F',
  },
  {
    id: 'social-spark',
    title: 'Social Spark',
    subtitle: '7 days of connection',
    description:
      'A week of reaching out. Small acts of connection that strengthen the relationships that matter most.',
    emoji: '💬',
    durationDays: 7,
    focusCategories: ['social'],
    accent: '#9BBDE0',
  },
  {
    id: 'deep-focus',
    title: 'Deep Focus',
    subtitle: '10 days of clarity',
    description:
      'Ten days to sharpen your attention. Declutter, plan, and build the focus habits that make hard things easier.',
    emoji: '🎯',
    durationDays: 10,
    focusCategories: ['productivity'],
    accent: '#D4A574',
  },
  {
    id: 'earth-days',
    title: 'Earth Days',
    subtitle: '7 days for the planet',
    description:
      'A week of small green choices. Reduce, reuse, and reconnect with the world around you.',
    emoji: '🌍',
    durationDays: 7,
    focusCategories: ['environment'],
    accent: '#A8C5BD',
  },
  {
    id: 'fresh-start',
    title: 'Fresh Start',
    subtitle: '14 days, all areas',
    description:
      'A balanced reset across every part of life — health, mind, people, focus, and planet. Perfect for finding your footing.',
    emoji: '🌱',
    durationDays: 14,
    focusCategories: [],
    accent: '#7C9A92',
  },
];

export const CHAPTER_MAP: Record<string, LifeChapter> = Object.fromEntries(
  LIFE_CHAPTERS.map(c => [c.id, c])
);
