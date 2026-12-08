import { buildPersonalizationProfile } from './personalizationService';
import { CompletedChallenge } from '../types';
import { offsetDateKey, toDateKey } from '../utils/date';

const makeCompletion = (challengeId: string, date: string, hour: number): CompletedChallenge => ({
  challengeId,
  date,
  completedAt: `2026-07-${date.split('-')[2].padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00.000Z`,
  pointsEarned: 10,
  bonusPoints: 0,
});

describe('buildPersonalizationProfile', () => {
  it('returns defaults for empty completions', () => {
    const p = buildPersonalizationProfile([]);
    expect(p.peakTimeOfDay).toBeNull();
    expect(p.difficultyTier).toBe('easy');
    expect(p.preferShortTasks).toBe(false);
    expect(p.consistencyTrend).toBe('stable');
    expect(p.recentWeekCount).toBe(0);
  });

  it('detects peak time of day with enough data', () => {
    const completions = Array.from({ length: 5 }, (_, i) =>
      makeCompletion('h1', `2026-07-${10 + i}`, 8),
    );
    const p = buildPersonalizationProfile(completions);
    expect(p.peakTimeOfDay).toBe('morning');
  });

  it('does not unlock hard tier at exactly five completions in seven days', () => {
    const today = toDateKey(new Date());
    const completions = Array.from({ length: 5 }, (_, i) =>
      makeCompletion('h1', offsetDateKey(today, -i), 8),
    );

    expect(buildPersonalizationProfile(completions).difficultyTier).toBe('any');
  });

  it('unlocks hard tier only above five completions in seven days', () => {
    const today = toDateKey(new Date());
    const completions = Array.from({ length: 6 }, (_, i) =>
      makeCompletion('h1', offsetDateKey(today, -i), 8),
    );

    expect(buildPersonalizationProfile(completions).difficultyTier).toBe('hard');
  });

  it('identifies unexplored categories', () => {
    const completions = [
      makeCompletion('h1', '2026-07-01', 10),
      makeCompletion('h2', '2026-07-02', 10),
    ];
    const p = buildPersonalizationProfile(completions);
    expect(p.unexploredCategories).toContain('social');
    expect(p.unexploredCategories).toContain('mindfulness');
    expect(p.unexploredCategories).toContain('productivity');
    expect(p.unexploredCategories).toContain('environment');
    expect(p.unexploredCategories).not.toContain('health');
  });
});
