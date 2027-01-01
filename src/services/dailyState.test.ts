jest.mock('./firebase', () => ({ db: {} }));
jest.mock('./demoMode', () => ({
  ...jest.requireActual('./demoMode'),
  isFirebaseConfigured: () => true,
}));
jest.mock('./challengeService', () => ({
  completeChallenge: jest.fn(),
  getAllCompletions: jest.fn(),
}));
jest.mock('./challengeEngine', () => ({
  ...jest.requireActual('./challengeEngine'),
  getOrAssignDailyChallenge: jest.fn(),
}));
jest.mock('./streakService', () => ({
  ...jest.requireActual('./streakService'),
  getStreakRecord: jest.fn(),
}));
jest.mock('./preferencesService', () => ({ getPreferences: jest.fn() }));

import { getChallengeById } from '../constants/challenges';
import { selectTodayChallenge, selectTodayCompletion } from '../store/challengeStore';
import { useAppStore } from '../store/useAppStore';
import { Challenge, CompletedChallenge, StreakRecord } from '../types';
import { offsetDateKey, todayStr } from '../utils/date';
import { getOrAssignDailyChallenge } from './challengeEngine';
import { completeChallenge, getAllCompletions } from './challengeService';
import { refreshDailyState } from './dailyState';
import { DEMO_UID, signInAsDemo } from './demoMode';
import { getPreferences } from './preferencesService';
import { getStreakRecord } from './streakService';

const UID = 'real-uid';
const today = todayStr();
const yesterday = offsetDateKey(today, -1);
const challenge = getChallengeById('h1') as Challenge;
const other = getChallengeById('h2') as Challenge;

const win = (date: string): CompletedChallenge => ({
  challengeId: 'h1',
  completedAt: `${date}T10:00:00.000Z`,
  date,
  pointsEarned: 10,
  bonusPoints: 0,
});

const streak = (current: number, lastCompletedDate: string): StreakRecord => ({
  uid: UID,
  current,
  longest: current,
  lastCompletedDate,
  totalDays: current,
  graceDayActive: false,
  updatedAt: today,
});

const state = () => useAppStore.getState();

beforeEach(() => {
  jest.clearAllMocks();
  state().signOut();
  state().setUser({ uid: UID, email: null, displayName: 'Ana' });
  (getPreferences as jest.Mock).mockResolvedValue(null);
  (getStreakRecord as jest.Mock).mockResolvedValue(streak(1, yesterday));
  (getAllCompletions as jest.Mock).mockResolvedValue([win(yesterday)]);
  (getOrAssignDailyChallenge as jest.Mock).mockResolvedValue(challenge);
  (completeChallenge as jest.Mock).mockResolvedValue(null);
});

describe('refreshDailyState', () => {
  it('fills the store from Firestore', async () => {
    await refreshDailyState(UID);
    expect(state().allCompletions).toEqual([win(yesterday)]);
    expect(state().streak?.current).toBe(1);
    expect(selectTodayChallenge(state())).toBe(challenge);
    expect(selectTodayCompletion(state())).toBeNull();
  });

  it('keeps the last known state when every request fails', async () => {
    state().setAllCompletions([win(yesterday)]);
    state().setStreak(streak(4, yesterday));
    state().setTodayChallenge(other, today);
    for (const fn of [
      getPreferences,
      getStreakRecord,
      getAllCompletions,
      getOrAssignDailyChallenge,
    ])
      (fn as jest.Mock).mockRejectedValue(new Error('offline'));

    await refreshDailyState(UID);

    expect(state().allCompletions).toEqual([win(yesterday)]);
    expect(state().streak?.current).toBe(4);
    expect(selectTodayChallenge(state())).toBe(other);
  });

  it('still offers a challenge on a new day without a connection', async () => {
    state().setTodayChallenge(other, yesterday);
    (getOrAssignDailyChallenge as jest.Mock).mockRejectedValue(new Error('offline'));
    await refreshDailyState(UID);
    expect(selectTodayChallenge(state())).not.toBeNull();
  });

  it('keeps and re-sends a win from today that never reached the server', async () => {
    state().setAllCompletions([win(today), win(yesterday)]);
    state().setStreak(streak(2, today));

    await refreshDailyState(UID);

    expect(selectTodayCompletion(state())).toEqual(win(today));
    expect(state().streak?.current).toBe(2);
    expect(completeChallenge).toHaveBeenCalledWith(UID, 'h1', undefined);
  });

  it('drops the result when the user signed out while it was loading', async () => {
    const pending = refreshDailyState(UID);
    state().signOut();
    await pending;
    expect(state().allCompletions).toEqual([]);
    expect(state().todayChallenge).toBeNull();
  });

  it('leaves seeded demo data alone', async () => {
    signInAsDemo();
    const before = state();
    await refreshDailyState(DEMO_UID);
    expect(state().allCompletions).toBe(before.allCompletions);
    expect(state().todayChallenge).toBe(before.todayChallenge);
    expect(getAllCompletions).not.toHaveBeenCalled();
  });
});

describe('store state across days', () => {
  it('does not treat yesterday’s win or challenge as today’s', () => {
    state().setAllCompletions([win(yesterday)]);
    state().setTodayChallenge(challenge, yesterday);
    expect(selectTodayCompletion(state())).toBeNull();
    expect(selectTodayChallenge(state())).toBeNull();
  });

  it('loading the day does not raise the flag that unmounts the navigator', () => {
    state().setLoadingDay(true);
    expect(state().isLoading).toBe(false);
  });

  it('ends a chapter once it is completed', () => {
    state().startChapter('mindful-reset', yesterday);
    state().completeChapter('mindful-reset');
    expect(state().activeChapter).toBeNull();
    expect(state().completedChapterIds).toEqual(['mindful-reset']);
  });
});
