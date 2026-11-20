export type Category = 'health' | 'social' | 'mindfulness' | 'productivity' | 'environment';

export type Difficulty = 'easy' | 'medium' | 'hard';

// ─── Challenge catalog entry ───────────────────────────────────────────────
export interface Challenge {
  id: string;
  title: string;
  description: string;
  category: Category;
  emoji: string;
  duration?: string;
  durationMinutes: number;
  difficulty: Difficulty;
  points: number;
  tip?: string;
}

// ─── Firestore: dailyChallenges/{uid}_{date} ──────────────────────────────
export interface DailyChallenge {
  uid: string;
  date: string;
  challengeId: string;
  assignedAt: string;
  completed: boolean;
  completedAt?: string;
}

// ─── Firestore: challengeHistory/{uid}_{date} ─────────────────────────────
export interface ChallengeHistoryEntry {
  uid: string;
  date: string;
  challengeId: string;
  completedAt: string;
  note?: string;
  pointsEarned: number;
  streakAtCompletion: number;
  bonusPoints: number;
}

// ─── Firestore: preferences/{uid} ─────────────────────────────────────────
export interface UserPreferences {
  uid: string;
  preferredCategories: Category[];
  categoryWeights: Record<Category, number>;
  updatedAt: string;
}

// ─── Firestore: streaks/{uid} ─────────────────────────────────────────────
export interface StreakRecord {
  uid: string;
  current: number;
  longest: number;
  lastCompletedDate: string;
  totalDays: number;
  /** True when streak was preserved via a grace day on the most recent update */
  graceDayActive: boolean;
  updatedAt: string;
}

// ─── Firestore: users/{uid} ───────────────────────────────────────────────
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  preferredCategories: Category[];
  createdAt: string;
  totalCompleted: number;
  totalPoints: number;
  /** Short shareable code others use to add this user as a friend */
  friendCode?: string;
}

// ─── Firestore: achievements/{uid} ────────────────────────────────────────
export interface AchievementRecord {
  uid: string;
  /** Map of achievement id → ISO timestamp when unlocked (absent = locked) */
  unlocked: Record<string, string>;
  updatedAt: string;
}

// ─── Static achievement definition (client-side) ──────────────────────────
export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  emoji: string;
  /** XP bonus awarded when first unlocked */
  xpBonus: number;
  /** Category the achievement belongs to for grouping */
  group: 'milestones' | 'streaks' | 'categories' | 'points';
}

// ─── XP level definition ──────────────────────────────────────────────────
export interface XPLevel {
  level: number;
  title: string;
  emoji: string;
  /** Minimum XP to reach this level */
  minXP: number;
  /** XP required to reach next level (undefined for max level) */
  nextXP?: number;
}

// ─── Insight message ──────────────────────────────────────────────────────
export interface InsightMessage {
  id: string;
  text: string;
  evidence: string;
  /** Category this insight relates to, if any */
  category?: Category;
  icon: string;
}

// ─── Social / Friends ─────────────────────────────────────────────────────
/** Firestore: users/{uid}/friends/{friendUid} — a stored friendship edge. */
export interface Friend {
  uid: string;
  displayName: string;
  /** ISO timestamp the friendship was created */
  since: string;
}

/** Friend with live stats, assembled for display. */
export interface FriendSummary {
  uid: string;
  displayName: string;
  currentStreak: number;
  longestStreak: number;
  totalCompleted: number;
  totalPoints: number;
  /** True if the friend completed a challenge today */
  completedToday: boolean;
}

// ─── Grace day status ─────────────────────────────────────────────────────
export type GraceDayStatus = 'safe' | 'at_risk' | 'lost';

// ─── Coach Mode ───────────────────────────────────────────────────────────
/** A single turn in the coaching conversation. */
export interface CoachMessage {
  id: string;
  role: 'user' | 'coach';
  text: string;
  /** ISO timestamp */
  createdAt: string;
}

/** Snapshot of the user's stats passed to the coach for grounded replies. */
export interface CoachContext {
  displayName: string;
  currentStreak: number;
  longestStreak: number;
  totalCompleted: number;
  totalPoints: number;
  recentWeekCount: number;
  topCategory: string | null;
  activeChapterTitle: string | null;
}

// ─── Life Chapters ────────────────────────────────────────────────────────
/** A themed, multi-day journey that biases the daily challenge toward a theme. */
export interface LifeChapter {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  emoji: string;
  durationDays: number;
  /** Categories this chapter emphasizes. Empty array = balanced across all. */
  focusCategories: Category[];
  /** Accent hex used for the chapter card and completion UI */
  accent: string;
  /** Badge emoji awarded on completion */
  badgeEmoji: string;
  /** Bonus XP awarded on completion */
  xpReward: number;
}

/** Persisted state of the user's currently active chapter (one at a time). */
export interface ActiveChapter {
  chapterId: string;
  /** YYYY-MM-DD the chapter was started */
  startDate: string;
}

/** Derived chapter progress, computed from completion history. */
export interface ChapterProgress {
  /** 1-based current day within the chapter window */
  dayIndex: number;
  totalDays: number;
  /** Distinct days completed within the chapter window */
  completedCount: number;
  /** 0–1 fraction of days completed */
  fraction: number;
  isComplete: boolean;
  /** True once the calendar window has fully elapsed */
  windowElapsed: boolean;
}

// ─── Personalization ──────────────────────────────────────────────────────
export type TimeOfDay = 'morning' | 'midday' | 'afternoon' | 'evening' | 'night';

export interface PersonalizationProfile {
  /** Hour-of-day bucket with the most completions (null until ≥5 completions) */
  peakTimeOfDay: TimeOfDay | null;
  /** Lifetime completions per category */
  categoryCompletions: Record<Category, number>;
  /** Categories with zero lifetime completions */
  unexploredCategories: Category[];
  /** 'easy' = struggling (<4/14d), 'any' = normal, 'hard' = experienced (>5/7d) */
  difficultyTier: 'easy' | 'any' | 'hard';
  /** True when average completed challenge duration (last 14 days) is < 7 min */
  preferShortTasks: boolean;
  /** Trend comparing last 7 days vs prior 7 days */
  consistencyTrend: 'improving' | 'stable' | 'declining';
  /** Raw count: completions in the last 7 days */
  recentWeekCount: number;
}

// ─── Local completion state ───────────────────────────────────────────────
export interface CompletedChallenge {
  challengeId: string;
  completedAt: string;
  date: string;
  note?: string;
  pointsEarned: number;
  bonusPoints: number;
}

// ─── Points award ─────────────────────────────────────────────────────────
export interface PointsAward {
  base: number;
  bonus: number;
  total: number;
  streakMilestone?: number;
  isStreakRestored: boolean;
  newStreak: number;
  newlyUnlockedAchievements: string[];
}

// ─── Navigation ───────────────────────────────────────────────────────────
export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Login: undefined;
  Signup: undefined;
  Main: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  DailyChallenge: undefined;
  Progress: undefined;
  Profile: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
};
