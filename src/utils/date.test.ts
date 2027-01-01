import { formatDate, getDayLabel, getGreeting, weekStartKey } from './date';

const mockNow = (iso: string) => jest.useFakeTimers({ now: new Date(iso).getTime() });

afterEach(() => jest.useRealTimers());

describe('formatDate', () => {
  it('formats a date string', () => {
    const result = formatDate('2026-07-13');
    expect(result).toMatch(/Mon/);
    expect(result).toMatch(/13/);
  });
});

describe('getDayLabel', () => {
  it('returns "Today" for today', () => {
    mockNow('2026-07-13T12:00:00.000Z');
    expect(getDayLabel('2026-07-13')).toBe('Today');
  });

  it('returns "Yesterday" for yesterday', () => {
    mockNow('2026-07-13T12:00:00.000Z');
    expect(getDayLabel('2026-07-12')).toBe('Yesterday');
  });

  it('returns weekday for older dates', () => {
    mockNow('2026-07-13T12:00:00.000Z');
    const label = getDayLabel('2026-07-10');
    expect(['Fri', 'Friday']).toContain(label);
  });
});

describe('getGreeting', () => {
  it('returns morning greeting before noon', () => {
    mockNow('2026-07-13T08:00:00.000Z');
    expect(getGreeting()).toBe('Good morning');
  });

  it('returns afternoon greeting 12-17', () => {
    mockNow('2026-07-13T14:00:00.000Z');
    expect(getGreeting()).toBe('Good afternoon');
  });

  it('returns evening greeting after 17', () => {
    mockNow('2026-07-13T20:00:00.000Z');
    expect(getGreeting()).toBe('Good evening');
  });
});

describe('weekStartKey', () => {
  it('is the Monday on or before the date, across a month or year end', () => {
    expect(weekStartKey('2026-07-13')).toBe('2026-07-13');
    expect(weekStartKey('2026-07-19')).toBe('2026-07-13');
    expect(weekStartKey('2027-01-01')).toBe('2026-12-28');
  });
});
