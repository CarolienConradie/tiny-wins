/**
 * Streak Service
 *
 * Grace-day rules:
 *   lastCompleted == today       → idempotent, no change
 *   lastCompleted == yesterday   → streak extends normally
 *   lastCompleted == 2 days ago  → uses the streak's one grace day and extends;
 *                                  resets to 1 if that was already used
 *   lastCompleted <  2 days ago  → streak resets to 1
 */

import { doc, getDoc } from 'firebase/firestore';
import { offsetDateKey } from '../utils/date';
import { db } from './firebase';
import { GraceDayStatus, StreakRecord } from '../types';
import { STREAK_MILESTONES } from '../constants/challenges';
import { isDemoUid, isFirebaseConfigured } from './demoMode';

// ─── Date helpers ─────────────────────────────────────────────────────────

// ─── Read ─────────────────────────────────────────────────────────────────

export const getStreakRecord = async (uid: string): Promise<StreakRecord | null> => {
  if (isDemoUid(uid) || !isFirebaseConfigured()) return null;
  const snap = await getDoc(doc(db, 'streaks', uid));
  return snap.exists() ? (snap.data() as StreakRecord) : null;
};

/** Derive the grace day UI status from a streak record, relative to today. */
export const getGraceDayStatus = (streak: StreakRecord | null, today: string): GraceDayStatus => {
  if (!streak || streak.lastCompletedDate === today) return 'safe';
  if (streak.lastCompletedDate === offsetDateKey(today, -1)) return 'safe';
  if (streak.lastCompletedDate === offsetDateKey(today, -2) && !streak.graceDayActive) {
    return 'at_risk';
  }
  return 'lost';
};

/** The streak to show: a stored count stays as it was until the next win, even after it lapses. */
export const getCurrentStreak = (streak: StreakRecord | null, today: string): number =>
  !streak || getGraceDayStatus(streak, today) === 'lost' ? 0 : streak.current;

// ─── Update ───────────────────────────────────────────────────────────────

export interface StreakUpdateResult {
  record: StreakRecord;
  milestoneBonus: number;
  milestone?: number;
  wasReset: boolean;
  alreadyCounted: boolean;
}

export const calculateStreakUpdate = (
  uid: string,
  existing: StreakRecord | null,
  date: string,
  now: string,
): StreakUpdateResult => {
  if (!existing) {
    const record: StreakRecord = {
      uid,
      current: 1,
      longest: 1,
      lastCompletedDate: date,
      totalDays: 1,
      graceDayActive: false,
      updatedAt: now,
    };
    return { record, milestoneBonus: 0, wasReset: false, alreadyCounted: false };
  }

  if (existing.lastCompletedDate === date) {
    return { record: existing, milestoneBonus: 0, wasReset: false, alreadyCounted: true };
  }

  // The same check the screens show, so a streak on display is one a win extends.
  const status = getGraceDayStatus(existing, date);
  const wasReset = status === 'lost';
  const newCurrent = wasReset ? 1 : existing.current + 1;

  const record: StreakRecord = {
    uid,
    current: newCurrent,
    longest: Math.max(existing.longest, newCurrent),
    lastCompletedDate: date,
    totalDays: existing.totalDays + 1,
    graceDayActive: !wasReset && (status === 'at_risk' || existing.graceDayActive),
    updatedAt: now,
  };

  const milestone = STREAK_MILESTONES[newCurrent] ? newCurrent : undefined;
  const milestoneBonus = milestone ? STREAK_MILESTONES[milestone].bonus : 0;

  return { record, milestoneBonus, milestone, wasReset, alreadyCounted: false };
};
