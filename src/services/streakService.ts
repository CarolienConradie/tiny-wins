/**
 * Streak Service
 *
 * Grace-day rules:
 *   lastCompleted == today       → idempotent, no change
 *   lastCompleted == yesterday   → streak extends normally
 *   lastCompleted == 2 days ago  → grace day: streak preserved, graceDayActive = true
 *   lastCompleted <  2 days ago  → streak resets to 1
 */

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { GraceDayStatus, StreakRecord } from '../types';
import { STREAK_MILESTONES } from '../constants/challenges';
import { isDemoUid, isFirebaseConfigured } from './demoMode';

// ─── Date helpers ─────────────────────────────────────────────────────────

const offsetDate = (date: string, days: number): string => {
  // Parse as UTC to avoid the timezone off-by-one: `new Date('YYYY-MM-DDT00:00:00')`
  // is local-midnight, and `.toISOString()` then shifts back to UTC — for any
  // negative UTC offset, that flips the calendar day and grace-day windows
  // stop matching. Use `Date.UTC` on the components so both ends stay in UTC.
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  t.setUTCDate(t.getUTCDate() + days);
  return t.toISOString().split('T')[0];
};

// ─── Read ─────────────────────────────────────────────────────────────────

export const getStreakRecord = async (uid: string): Promise<StreakRecord | null> => {
  if (isDemoUid(uid) || !isFirebaseConfigured()) return null;
  const snap = await getDoc(doc(db, 'streaks', uid));
  return snap.exists() ? (snap.data() as StreakRecord) : null;
};

/** Derive the grace day UI status from a streak record, relative to today. */
export const getGraceDayStatus = (streak: StreakRecord | null, today: string): GraceDayStatus => {
  if (!streak || streak.lastCompletedDate === today) return 'safe';
  if (streak.lastCompletedDate === offsetDate(today, -1)) return 'safe';
  if (streak.lastCompletedDate === offsetDate(today, -2)) return 'at_risk';
  return 'lost';
};

// ─── Update ───────────────────────────────────────────────────────────────

export interface StreakUpdateResult {
  record: StreakRecord;
  milestoneBonus: number;
  milestone?: number;
  wasReset: boolean;
  alreadyCounted: boolean;
}

export const updateStreak = async (uid: string, date: string): Promise<StreakUpdateResult> => {
  if (isDemoUid(uid) || !isFirebaseConfigured()) {
    const record: StreakRecord = {
      uid,
      current: 1,
      longest: 1,
      lastCompletedDate: date,
      totalDays: 1,
      graceDayActive: false,
      updatedAt: new Date().toISOString(),
    };
    return { record, milestoneBonus: 0, wasReset: false, alreadyCounted: false };
  }
  const ref = doc(db, 'streaks', uid);
  const snap = await getDoc(ref);
  const now = new Date().toISOString();

  // First-ever completion
  if (!snap.exists()) {
    const record: StreakRecord = {
      uid,
      current: 1,
      longest: 1,
      lastCompletedDate: date,
      totalDays: 1,
      graceDayActive: false,
      updatedAt: now,
    };
    await setDoc(ref, record);
    return { record, milestoneBonus: 0, wasReset: false, alreadyCounted: false };
  }

  const existing = snap.data() as StreakRecord;

  // Idempotent — already counted today
  if (existing.lastCompletedDate === date) {
    return { record: existing, milestoneBonus: 0, wasReset: false, alreadyCounted: true };
  }

  const yesterday = offsetDate(date, -1);
  const twoDaysAgo = offsetDate(date, -2);

  let newCurrent: number;
  let wasReset = false;
  let graceDayActive = false;

  if (existing.lastCompletedDate === yesterday || existing.lastCompletedDate === twoDaysAgo) {
    // Consecutive or within grace day — streak continues
    newCurrent = existing.current + 1;
    graceDayActive = false;
  } else {
    // Missed more than the grace window — reset
    newCurrent = 1;
    wasReset = true;
  }

  const newLongest = Math.max(existing.longest, newCurrent);

  const record: StreakRecord = {
    uid,
    current: newCurrent,
    longest: newLongest,
    lastCompletedDate: date,
    totalDays: existing.totalDays + 1,
    graceDayActive,
    updatedAt: now,
  };

  await setDoc(ref, record);

  const milestone = STREAK_MILESTONES[newCurrent] ? newCurrent : undefined;
  const milestoneBonus = milestone ? STREAK_MILESTONES[milestone].bonus : 0;

  return { record, milestoneBonus, milestone, wasReset, alreadyCounted: false };
};

/**
 * Called on app load to flag whether the user's active streak is now at risk.
 * Updates graceDayActive in Firestore if status changed.
 */
export const refreshGraceDayFlag = async (
  uid: string,
  today: string,
): Promise<StreakRecord | null> => {
  const snap = await getDoc(doc(db, 'streaks', uid));
  if (!snap.exists()) return null;

  const record = snap.data() as StreakRecord;
  const status = getGraceDayStatus(record, today);
  const shouldBeActive = status === 'at_risk';

  if (record.graceDayActive !== shouldBeActive) {
    const updated = {
      ...record,
      graceDayActive: shouldBeActive,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'streaks', uid), updated);
    return updated;
  }

  return record;
};
