import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  increment,
  runTransaction,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  AchievementRecord,
  ChallengeHistoryEntry,
  CompletedChallenge,
  PointsAward,
  StreakRecord,
} from '../types';
import { getChallengeById } from '../constants/challenges';
import { calculateStreakUpdate } from './streakService';
import { calculateAchievementUnlock } from './achievementService';
import { buildPersonalizationProfile, getXpMultiplier } from './personalizationService';
import { isDemoUid, isFirebaseConfigured } from './demoMode';
import { offsetDateKey, todayStr } from '../utils/date';

const completedFromEntry = (entry: ChallengeHistoryEntry): CompletedChallenge => ({
  challengeId: entry.challengeId,
  completedAt: entry.completedAt,
  date: entry.date,
  note: entry.note,
  pointsEarned: entry.pointsEarned,
  bonusPoints: entry.bonusPoints,
});

// ─── Complete a challenge ─────────────────────────────────────────────────

export const completeChallenge = async (
  uid: string,
  challengeId: string,
  note?: string,
): Promise<PointsAward> => {
  const date = todayStr();
  const historyId = `${uid}_${date}`;
  const now = new Date().toISOString();

  const challenge = getChallengeById(challengeId);
  if (!challenge) throw new Error(`Challenge ${challengeId} not found`);

  if (isDemoUid(uid) || !isFirebaseConfigured()) {
    return {
      base: challenge.points,
      bonus: 0,
      total: challenge.points,
      streakMilestone: undefined,
      isStreakRestored: false,
      newStreak: 0,
      newlyUnlockedAchievements: [],
    };
  }

  const priorCompletions = await getAllCompletions(uid);

  return runTransaction(db, async (tx) => {
    const [historySnap, streakSnap, userSnap, achievementSnap] = await Promise.all([
      tx.get(doc(db, 'challengeHistory', historyId)),
      tx.get(doc(db, 'streaks', uid)),
      tx.get(doc(db, 'users', uid)),
      tx.get(doc(db, 'achievements', uid)),
    ]);

    const streakRecord = streakSnap.exists() ? (streakSnap.data() as StreakRecord) : null;

    if (historySnap.exists()) {
      const existing = historySnap.data() as ChallengeHistoryEntry;
      return {
        base: existing.pointsEarned,
        bonus: existing.bonusPoints,
        total: existing.pointsEarned + existing.bonusPoints,
        streakMilestone: undefined,
        isStreakRestored: false,
        newStreak: streakRecord?.current ?? 0,
        newlyUnlockedAchievements: [],
      };
    }

    const cumulativePoints = userSnap.exists()
      ? ((userSnap.data()?.totalPoints as number) ?? 0)
      : 0;

    const streakResult = calculateStreakUpdate(uid, streakRecord, date, now);
    const personalization =
      priorCompletions.length > 0 ? buildPersonalizationProfile(priorCompletions) : null;
    const basePoints = challenge.points * getXpMultiplier(personalization);
    const totalPoints = basePoints + streakResult.milestoneBonus;

    const entry: ChallengeHistoryEntry = {
      uid,
      date,
      challengeId,
      completedAt: now,
      note,
      pointsEarned: basePoints,
      streakAtCompletion: streakResult.record.current,
      bonusPoints: streakResult.milestoneBonus,
    };

    const achievementRecord: AchievementRecord = achievementSnap.exists()
      ? (achievementSnap.data() as AchievementRecord)
      : { uid, unlocked: {}, updatedAt: now };

    const achievementResult = calculateAchievementUnlock(
      achievementRecord,
      {
        uid,
        allCompletions: [...priorCompletions, completedFromEntry(entry)],
        streak: streakResult.record,
        totalPoints: cumulativePoints + totalPoints,
      },
      now,
    );

    tx.set(doc(db, 'challengeHistory', historyId), entry);
    tx.set(doc(db, 'streaks', uid), streakResult.record);
    tx.set(
      doc(db, 'dailyChallenges', `${uid}_${date}`),
      { completed: true, completedAt: now },
      { merge: true },
    );
    tx.set(
      doc(db, 'users', uid),
      {
        totalCompleted: increment(1),
        totalPoints: increment(totalPoints + achievementResult.bonusXP),
      },
      { merge: true },
    );
    if (achievementResult.newlyUnlocked.length > 0) {
      tx.set(doc(db, 'achievements', uid), achievementResult.record);
    }

    return {
      base: basePoints,
      bonus: streakResult.milestoneBonus,
      total: totalPoints,
      streakMilestone: streakResult.milestone,
      isStreakRestored: streakResult.wasReset,
      newStreak: streakResult.record.current,
      newlyUnlockedAchievements: achievementResult.newlyUnlocked,
    };
  });
};

// ─── Read today's completion ──────────────────────────────────────────────

export const getTodayCompletion = async (uid: string): Promise<CompletedChallenge | null> => {
  if (isDemoUid(uid) || !isFirebaseConfigured()) return null;
  const snap = await getDoc(doc(db, 'challengeHistory', `${uid}_${todayStr()}`));
  if (!snap.exists()) return null;
  const d = snap.data() as ChallengeHistoryEntry;
  return {
    challengeId: d.challengeId,
    completedAt: d.completedAt,
    date: d.date,
    note: d.note,
    pointsEarned: d.pointsEarned,
    bonusPoints: d.bonusPoints,
  };
};

// ─── Read week completions ────────────────────────────────────────────────

export const getWeekCompletions = async (uid: string): Promise<CompletedChallenge[]> => {
  if (isDemoUid(uid) || !isFirebaseConfigured()) return [];
  const fromDate = offsetDateKey(todayStr(), -7);

  // No orderBy — avoids needing a composite Firestore index. Sort client-side.
  const q = query(
    collection(db, 'challengeHistory'),
    where('uid', '==', uid),
    where('date', '>=', fromDate),
  );

  const snap = await getDocs(q);
  return snap.docs
    .map((d) => completedFromEntry(d.data() as ChallengeHistoryEntry))
    .sort((a, b) => b.date.localeCompare(a.date));
};

// ─── Read all completions ─────────────────────────────────────────────────

export const getAllCompletions = async (uid: string): Promise<CompletedChallenge[]> => {
  if (isDemoUid(uid) || !isFirebaseConfigured()) return [];
  // No orderBy — avoids composite Firestore index requirement. Sort client-side.
  const q = query(collection(db, 'challengeHistory'), where('uid', '==', uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => completedFromEntry(d.data() as ChallengeHistoryEntry))
    .sort((a, b) => b.date.localeCompare(a.date));
};
