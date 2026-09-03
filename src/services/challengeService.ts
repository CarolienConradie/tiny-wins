import {
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  increment,
} from 'firebase/firestore';
import { db } from './firebase';
import { ChallengeHistoryEntry, CompletedChallenge, PointsAward } from '../types';
import { getChallengeById } from '../constants/challenges';
import { markDailyChallengeCompleted } from './challengeEngine';
import { updateStreak } from './streakService';
import { checkAndUnlockAchievements, AchievementCheckResult } from './achievementService';
import { buildPersonalizationProfile, getXpMultiplier } from './personalizationService';
import { isDemoUid, isFirebaseConfigured } from './demoMode';

const todayStr = () => new Date().toISOString().split('T')[0];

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

  // Demo mode — the caller (DailyChallengeScreen) already applied the
  // optimistic streak/points update via the store. There's nothing to persist
  // and no cumulative points to fetch; return a synthetic award.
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

  // Streak update is sequential (we need milestoneBonus before writing points)
  const streakResult = await updateStreak(uid, date);

  // Fetch all completions — used for personalization (XP multiplier) + achievements
  let allCompletions: CompletedChallenge[] = [];
  let cumulativePoints = 0;
  try {
    const [completions, userSnap] = await Promise.all([
      getAllCompletions(uid),
      getDoc(doc(db, 'users', uid)),
    ]);
    allCompletions = completions;
    cumulativePoints = userSnap.exists() ? ((userSnap.data().totalPoints as number) ?? 0) : 0;
  } catch {
    // non-critical; fall through with empty data
  }

  const personalization =
    allCompletions.length > 0 ? buildPersonalizationProfile(allCompletions) : null;
  const xpMultiplier = getXpMultiplier(personalization);

  const basePoints = challenge.points * xpMultiplier;
  const bonusPoints = streakResult.milestoneBonus;
  const totalPoints = basePoints + bonusPoints;

  if (!streakResult.alreadyCounted) {
    const entry: ChallengeHistoryEntry = {
      uid,
      date,
      challengeId,
      completedAt: now,
      note,
      pointsEarned: basePoints,
      streakAtCompletion: streakResult.record.current,
      bonusPoints,
    };

    // All three writes run in parallel — cuts wall-clock time by ~2/3.
    // The users/{uid} totals write is client-driven and therefore
    // tamperable. Fixing that properly needs a Cloud Function, which this
    // project skips to stay on the free Firebase plan. See
    // [[tinywins-firestore-rules-findings]] for the trade-off analysis.
    await Promise.all([
      setDoc(doc(db, 'challengeHistory', historyId), entry),
      markDailyChallengeCompleted(uid, date, now),
      setDoc(
        doc(db, 'users', uid),
        { totalCompleted: increment(1), totalPoints: increment(totalPoints) },
        { merge: true },
      ),
    ]);
  }

  // Achievement check
  let newlyUnlockedAchievements: string[] = [];
  try {
    const result = await checkAndUnlockAchievements({
      uid,
      allCompletions,
      streak: streakResult.record,
      totalPoints: cumulativePoints + totalPoints,
    });
    newlyUnlockedAchievements = result.newlyUnlocked;
  } catch (e) {
    console.warn('Achievement check failed:', e);
  }

  return {
    base: basePoints,
    bonus: bonusPoints,
    total: totalPoints,
    streakMilestone: streakResult.milestone,
    isStreakRestored: streakResult.wasReset,
    newStreak: streakResult.record.current,
    newlyUnlockedAchievements,
  };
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
  const fromDate = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  })();

  // No orderBy — avoids needing a composite Firestore index. Sort client-side.
  const q = query(
    collection(db, 'challengeHistory'),
    where('uid', '==', uid),
    where('date', '>=', fromDate),
  );

  const snap = await getDocs(q);
  return snap.docs
    .map((d) => {
      const data = d.data() as ChallengeHistoryEntry;
      return {
        challengeId: data.challengeId,
        completedAt: data.completedAt,
        date: data.date,
        note: data.note,
        pointsEarned: data.pointsEarned,
        bonusPoints: data.bonusPoints,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
};

// ─── Read all completions ─────────────────────────────────────────────────

export const getAllCompletions = async (uid: string): Promise<CompletedChallenge[]> => {
  if (isDemoUid(uid) || !isFirebaseConfigured()) return [];
  // No orderBy — avoids composite Firestore index requirement. Sort client-side.
  const q = query(collection(db, 'challengeHistory'), where('uid', '==', uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => {
      const data = d.data() as ChallengeHistoryEntry;
      return {
        challengeId: data.challengeId,
        completedAt: data.completedAt,
        date: data.date,
        note: data.note,
        pointsEarned: data.pointsEarned,
        bonusPoints: data.bonusPoints,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
};
