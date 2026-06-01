import { AchievementDef } from '../types';

export const ACHIEVEMENTS: AchievementDef[] = [
  // ── Milestone achievements ─────────────────────────────────────────────
  {
    id: 'first_win',
    name: 'First Step',
    description: 'Complete your very first challenge.',
    emoji: '🌱',
    xpBonus: 20,
    group: 'milestones',
  },
  {
    id: 'wins_10',
    name: 'Ten Strong',
    description: 'Complete 10 challenges in total.',
    emoji: '🏅',
    xpBonus: 30,
    group: 'milestones',
  },
  {
    id: 'wins_25',
    name: 'Quarter Century',
    description: 'Complete 25 challenges.',
    emoji: '🎖️',
    xpBonus: 50,
    group: 'milestones',
  },
  {
    id: 'wins_50',
    name: 'Half Century',
    description: 'Complete 50 challenges.',
    emoji: '🏆',
    xpBonus: 100,
    group: 'milestones',
  },

  // ── Streak achievements ───────────────────────────────────────────────
  {
    id: 'streak_3',
    name: 'On a Roll',
    description: 'Reach a 3-day streak.',
    emoji: '🔥',
    xpBonus: 15,
    group: 'streaks',
  },
  {
    id: 'streak_7',
    name: 'Week Warrior',
    description: 'Reach a 7-day streak.',
    emoji: '⚡',
    xpBonus: 35,
    group: 'streaks',
  },
  {
    id: 'streak_14',
    name: 'Fortnight',
    description: 'Maintain a 14-day streak.',
    emoji: '💫',
    xpBonus: 60,
    group: 'streaks',
  },
  {
    id: 'streak_30',
    name: 'Monthly',
    description: 'Sustain a 30-day streak.',
    emoji: '🌙',
    xpBonus: 120,
    group: 'streaks',
  },

  // ── Category achievements ─────────────────────────────────────────────
  {
    id: 'health_5',
    name: 'Body Mover',
    description: 'Complete 5 health challenges.',
    emoji: '🌿',
    xpBonus: 25,
    group: 'categories',
  },
  {
    id: 'social_5',
    name: 'Heart Connector',
    description: 'Complete 5 social challenges.',
    emoji: '💌',
    xpBonus: 25,
    group: 'categories',
  },
  {
    id: 'mindfulness_5',
    name: 'Still Waters',
    description: 'Complete 5 mindfulness challenges.',
    emoji: '🧘',
    xpBonus: 25,
    group: 'categories',
  },
  {
    id: 'productivity_5',
    name: 'Clear Path',
    description: 'Complete 5 productivity challenges.',
    emoji: '⚡',
    xpBonus: 25,
    group: 'categories',
  },
  {
    id: 'environment_5',
    name: 'Earth Keeper',
    description: 'Complete 5 environment challenges.',
    emoji: '🌍',
    xpBonus: 25,
    group: 'categories',
  },

  // ── Points achievements ───────────────────────────────────────────────
  {
    id: 'xp_100',
    name: 'Century Club',
    description: 'Earn 100 XP.',
    emoji: '💯',
    xpBonus: 20,
    group: 'points',
  },
  {
    id: 'xp_500',
    name: 'High Achiever',
    description: 'Earn 500 XP.',
    emoji: '🌟',
    xpBonus: 50,
    group: 'points',
  },
];

export const ACHIEVEMENT_MAP = Object.fromEntries(
  ACHIEVEMENTS.map(a => [a.id, a])
) as Record<string, AchievementDef>;

/** Group labels for the achievements screen */
export const ACHIEVEMENT_GROUP_LABELS: Record<string, string> = {
  milestones: '🏅 Milestones',
  streaks:    '🔥 Streaks',
  categories: '🌈 Categories',
  points:     '⭐ XP',
};
