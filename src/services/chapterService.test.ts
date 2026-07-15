import { getChapterProgress } from './chapterService';
import { ActiveChapter, LifeChapter, CompletedChallenge } from '../types';

const chapter: LifeChapter = {
  id: 'chap_1',
  title: 'Test Chapter',
  subtitle: 'test',
  description: 'A test chapter',
  emoji: '📖',
  durationDays: 7,
  focusCategories: [],
  accent: '#fff',
  badgeEmoji: '📖',
  xpReward: 500,
};

const active: ActiveChapter = {
  chapterId: 'chap_1',
  startDate: '2026-07-01',
};

const completion = (date: string): CompletedChallenge => ({
  challengeId: 'h1',
  completedAt: `${date}T12:00:00.000Z`,
  date,
  pointsEarned: 10,
  bonusPoints: 0,
});

describe('getChapterProgress', () => {
  it('returns 0 progress on start day with no completions', () => {
    const p = getChapterProgress(active, chapter, '2026-07-01', []);
    expect(p.dayIndex).toBe(1);
    expect(p.completedCount).toBe(0);
    expect(p.fraction).toBe(0);
    expect(p.isComplete).toBe(false);
    expect(p.windowElapsed).toBe(false);
  });

  it('counts distinct days completed within the window', () => {
    const completions = [
      completion('2026-07-01'),
      completion('2026-07-02'),
      completion('2026-07-02'),
      completion('2026-07-04'),
    ];
    const p = getChapterProgress(active, chapter, '2026-07-04', completions);
    expect(p.completedCount).toBe(3);
    expect(p.fraction).toBeCloseTo(3 / 7);
  });

  it('marks window as elapsed when past duration', () => {
    const p = getChapterProgress(active, chapter, '2026-07-10', [completion('2026-07-01')]);
    expect(p.windowElapsed).toBe(true);
    expect(p.isComplete).toBe(true);
  });

  it('ignores completions outside the window', () => {
    const completions = [
      completion('2026-06-25'),
      completion('2026-07-10'),
    ];
    const p = getChapterProgress(active, chapter, '2026-07-03', completions);
    expect(p.completedCount).toBe(0);
  });
});
