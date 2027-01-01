import { generateInsights } from './insightService';
import { CompletedChallenge, StreakRecord, PersonalizationProfile } from '../types';

const makeCompletion = (challengeId: string, date: string): CompletedChallenge => ({
  challengeId,
  date,
  completedAt: `${date}T12:00:00.000Z`,
  pointsEarned: 10,
  bonusPoints: 0,
});

const streak = (current: number, longest?: number): StreakRecord => ({
  uid: 'test',
  current,
  longest: longest ?? current,
  lastCompletedDate: '2026-07-13',
  totalDays: current,
  graceDayActive: false,
  updatedAt: '2026-07-13T12:00:00.000Z',
});

/** Noon on the day of the streak's last win. */
const NOW = new Date('2026-07-13T12:00:00.000Z');

describe('generateInsights', () => {
  it('returns empty state insight for no completions', () => {
    const insights = generateInsights([], null);
    expect(insights).toHaveLength(1);
    expect(insights[0].id).toBe('empty');
  });

  it('includes strength insight when completions exist', () => {
    const completions = Array.from({ length: 3 }, (_, i) =>
      makeCompletion('h1', `2026-07-${10 + i}`),
    );
    const insights = generateInsights(completions, null);
    expect(insights.some((i) => i.id === 'strength')).toBe(true);
  });

  it('includes streak insight for 7+ day streak', () => {
    const completions = Array.from({ length: 7 }, (_, i) =>
      makeCompletion('h1', `2026-07-${7 + i}`),
    );
    const insights = generateInsights(completions, streak(7), null, NOW);
    expect(insights.some((i) => i.id === 'momentum')).toBe(true);
  });

  it('includes building insight for 3-6 day streak', () => {
    const completions = Array.from({ length: 3 }, (_, i) =>
      makeCompletion('h1', `2026-07-${11 + i}`),
    );
    const insights = generateInsights(completions, streak(3), null, NOW);
    expect(insights.some((i) => i.id === 'building')).toBe(true);
  });

  it('includes grace day warning when streak is at risk', () => {
    const twoDaysOn = new Date('2026-07-15T12:00:00.000Z');
    const insights = generateInsights(
      [makeCompletion('h1', '2026-07-13')],
      streak(2),
      null,
      twoDaysOn,
    );
    expect(insights.some((i) => i.id === 'grace')).toBe(true);
  });

  it('does not praise a streak that has lapsed', () => {
    const insights = generateInsights(
      [makeCompletion('h1', '2026-07-13')],
      streak(12),
      null,
      new Date('2026-07-25T12:00:00.000Z'),
    );
    expect(insights.some((i) => ['momentum', 'building', 'grace'].includes(i.id))).toBe(false);
  });

  it('returns all qualifying insights without truncation', () => {
    const completions = Array.from({ length: 50 }, (_, i) => {
      const day = 1 + Math.floor(i / 5);
      return makeCompletion(`h${(i % 5) + 1}`, `2026-06-${String(day).padStart(2, '0')}`);
    });
    const insights = generateInsights(completions, streak(30, 30), null, NOW);
    expect(insights.length).toBeGreaterThan(3);
  });

  it('deduplicates by id', () => {
    const profile: PersonalizationProfile = {
      peakTimeOfDay: 'morning',
      categoryCompletions: {
        health: 10,
        social: 0,
        mindfulness: 0,
        productivity: 0,
        environment: 0,
      },
      unexploredCategories: ['social', 'mindfulness', 'productivity', 'environment'],
      difficultyTier: 'any',
      preferShortTasks: false,
      consistencyTrend: 'improving',
      recentWeekCount: 5,
    };
    const completions = Array.from({ length: 10 }, (_, i) =>
      makeCompletion('h1', `2026-07-${3 + i}`),
    );
    const insights = generateInsights(completions, null, profile);
    const ids = insights.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('uses the injected clock for recent-window insights', () => {
    const completions = [
      makeCompletion('h1', '2026-07-10'),
      makeCompletion('h1', '2026-07-11'),
      makeCompletion('h1', '2026-07-12'),
      makeCompletion('s1', '2026-07-18'),
    ];

    const insights = generateInsights(
      completions,
      null,
      null,
      new Date('2026-07-20T12:00:00.000Z'),
    );

    expect(insights.some((i) => i.id === 'growth')).toBe(true);
  });

  it('attaches evidence to every insight and returns all qualifying insights', () => {
    const completions = Array.from({ length: 10 }, (_, i) =>
      makeCompletion('h1', `2026-07-${String(i + 1).padStart(2, '0')}`),
    );
    const insights = generateInsights(
      completions,
      streak(7),
      null,
      new Date('2026-07-15T12:00:00.000Z'),
    );

    expect(insights.length).toBeGreaterThan(3);
    expect(insights.every((i) => typeof i.evidence === 'string' && i.evidence.length > 0)).toBe(
      true,
    );
    expect(insights.find((i) => i.id === 'strength')?.evidence).toContain('10');
  });
});
