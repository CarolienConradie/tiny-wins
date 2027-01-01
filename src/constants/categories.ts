import { Category } from '../types';

export const ALL_CATEGORIES: Category[] = [
  'health',
  'social',
  'mindfulness',
  'productivity',
  'environment',
];

export const CATEGORY_LABELS: Record<Category, string> = {
  health: 'Health',
  social: 'Social',
  mindfulness: 'Mindfulness',
  productivity: 'Productivity',
  environment: 'Environment',
};

/** A record holding the same starting value for every category. */
export const categoryRecord = (value: number): Record<Category, number> =>
  Object.fromEntries(ALL_CATEGORIES.map((c) => [c, value])) as Record<Category, number>;
