import { badgeXP } from './achievementService';
import { summarizeProgress } from './progressService';
import { MAX_NOTE_LENGTH, planCompletion } from './completionPlan';
import { getChallengeById } from '../constants/challenges';
import { Challenge, CompletedChallenge, StreakRecord } from '../types';

const challenge = getChallengeById('h1') as Challenge;
const now = new Date(2026, 6, 13, 12);

const streak = (current: number, lastCompletedDate: string): StreakRecord => ({
  uid: 'u',
  current,
  longest: current,
  lastCompletedDate,
  totalDays: current,
  graceDayActive: false,
  updatedAt: '2026-07-01T00:00:00.000Z',
});

const win = (date: string): CompletedChallenge => ({
  challengeId: 'h1',
  completedAt: `${date}T03:00:00.000Z`,
  date,
  pointsEarned: 10,
  bonusPoints: 0,
});

const plan = (over: Partial<Parameters<typeof planCompletion>[0]> = {}) =>
  planCompletion({ uid: 'u', challenge, now, streak: null, history: [], ...over });

describe('planCompletion', () => {
  it('starts a streak of one for a first ever win', () => {
    const result = plan();
    expect(result.streak).toMatchObject({
      current: 1,
      longest: 1,
      lastCompletedDate: '2026-07-13',
    });
    expect(result.award.newlyUnlockedAchievements).toContain('first_win');
  });

  it('extends a streak on the grace day', () => {
    expect(plan({ streak: streak(5, '2026-07-11') }).award.newStreak).toBe(6);
  });

  it('restarts a streak that has lapsed, with no milestone bonus', () => {
    const { award } = plan({ streak: streak(6, '2026-07-01') });
    expect(award).toMatchObject({ newStreak: 1, bonus: 0 });
    expect(award.streakMilestone).toBeUndefined();
  });

  it('pays the milestone bonus when a live streak reaches it', () => {
    const { award } = plan({ streak: streak(6, '2026-07-12') });
    expect(award).toMatchObject({ newStreak: 7, bonus: 30, streakMilestone: 7 });
    expect(award.total).toBe(award.base + 30);
  });

  it('does not announce achievements the history had already earned', () => {
    const { award } = plan({ streak: streak(1, '2026-07-12'), history: [win('2026-07-12')] });
    expect(award.newlyUnlockedAchievements).not.toContain('first_win');
  });

  it('leaves an empty note out of the saved entry and caps a long one', () => {
    expect(plan({ note: '   ' }).entry).not.toHaveProperty('note');
    expect(plan({ note: 'x'.repeat(900) }).entry.note).toHaveLength(MAX_NOTE_LENGTH);
  });

  it('raises the total by the win plus the XP of every badge it announces', () => {
    const before = summarizeProgress([], null).totalPoints;
    const result = plan();
    const after = summarizeProgress([result.completion], result.streak).totalPoints;
    const announced = badgeXP(result.award.newlyUnlockedAchievements);
    expect(announced).toBeGreaterThan(0);
    expect(after - before).toBe(result.award.total + announced);
  });
});
