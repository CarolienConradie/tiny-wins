import { getDayLabel, getWeekDates, todayStr } from './date';

const pad = (n: number) => String(n).padStart(2, '0');

const localKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const NOW = new Date('2026-03-20T23:30:00.000Z');

beforeEach(() => {
  jest.useFakeTimers({ now: NOW.getTime() });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('local calendar date keys', () => {
  it('todayStr uses the device calendar day, not the UTC day', () => {
    expect(todayStr()).toBe(localKey(NOW));
  });

  it('getWeekDates uses the device calendar day, not the UTC day', () => {
    const expected = Array.from({ length: 7 }, (_, index) => {
      const d = new Date(NOW);
      d.setDate(d.getDate() - (6 - index));
      return localKey(d);
    });
    expect(getWeekDates()).toEqual(expected);
  });

  it('getDayLabel compares against the device calendar day', () => {
    expect(getDayLabel(localKey(NOW))).toBe('Today');
  });
});
