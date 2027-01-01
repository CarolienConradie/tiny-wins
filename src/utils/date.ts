export const toDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const todayStr = (): string => toDateKey(new Date());

export const offsetDateKey = (dateStr: string, days: number): string => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
};

export const previousDateKeys = (dateStr: string, count: number): string[] =>
  Array.from({ length: count }, (_, index) => offsetDateKey(dateStr, index - count));

/** Date key of the Monday that starts the week holding `dateStr`. */
export const weekStartKey = (dateStr: string): string => {
  const weekday = new Date(dateStr + 'T00:00:00').getDay();
  return offsetDateKey(dateStr, -((weekday + 6) % 7));
};

export const getWeekDates = (): string[] => {
  const dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(toDateKey(d));
  }
  return dates;
};

export const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

export const getDayLabel = (dateStr: string): string => {
  const today = todayStr();
  const yesterdayStr = offsetDateKey(today, -1);

  if (dateStr === today) return 'Today';
  if (dateStr === yesterdayStr) return 'Yesterday';

  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', { weekday: 'short' });
};

export const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};
