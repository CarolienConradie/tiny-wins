import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';
import { CompletedChallenge } from '../types';

interface Props {
  completions: CompletedChallenge[];
}

const WEEKS = 14;
const DAYS = 7;
const CELL = 16;
const GAP = 3;
const DAY_LABELS = ['M', '', 'W', '', 'F', '', 'S'];

const toDateStr = (d: Date) => d.toISOString().split('T')[0];

const addDays = (d: Date, n: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
};

const areCompletionsEqual = (a: CompletedChallenge[], b: CompletedChallenge[]) =>
  a.length === b.length &&
  a.every((c, i) => c.date === b[i].date && c.challengeId === b[i].challengeId);

export const CompletionCalendar: React.FC<Props> = React.memo(
  ({ completions }) => {
    const { grid, monthLabels, todayStr } = useMemo(() => {
      const today = new Date();
      const ts = toDateStr(today);

      // Align start to Monday of the week 13 weeks ago
      const dow = today.getDay(); // 0=Sun
      const daysToMonday = dow === 0 ? 6 : dow - 1;
      const thisMonday = addDays(today, -daysToMonday);
      const startDate = addDays(thisMonday, -(WEEKS - 1) * 7);

      // Build grid[week][day] where day 0 = Monday
      const g: { date: string; isFuture: boolean }[][] = [];
      const labels: (string | null)[] = [];

      for (let w = 0; w < WEEKS; w++) {
        const week: { date: string; isFuture: boolean }[] = [];
        for (let d = 0; d < DAYS; d++) {
          const cell = addDays(startDate, w * 7 + d);
          const ds = toDateStr(cell);
          week.push({ date: ds, isFuture: ds > ts });
        }
        g.push(week);

        // Month label: show when week changes month vs previous
        const firstDay = new Date(week[0].date + 'T00:00:00');
        if (w === 0) {
          labels.push(firstDay.toLocaleString('default', { month: 'short' }));
        } else {
          const prevFirst = new Date(g[w - 1][0].date + 'T00:00:00');
          labels.push(
            firstDay.getMonth() !== prevFirst.getMonth()
              ? firstDay.toLocaleString('default', { month: 'short' })
              : null,
          );
        }
      }

      return { grid: g, monthLabels: labels, todayStr: ts };
    }, []);

    const completionSet = useMemo(() => new Set(completions.map((c) => c.date)), [completions]);

    return (
      <View style={styles.container}>
        {/* Month labels row */}
        <View style={styles.monthRow}>
          <View style={styles.dayLabelSpacer} />
          {monthLabels.map((label, wi) => (
            <View key={wi} style={styles.monthCell}>
              {label && <Text style={styles.monthText}>{label}</Text>}
            </View>
          ))}
        </View>

        {/* Grid rows — one row per day of week */}
        {DAY_LABELS.map((dayLabel, di) => (
          <View key={di} style={styles.row}>
            <Text style={styles.dayLabel}>{dayLabel}</Text>
            {grid.map((week, wi) => {
              const cell = week[di];
              const done = completionSet.has(cell.date);
              const isToday = cell.date === todayStr;
              return (
                <View
                  key={wi}
                  style={[
                    styles.cell,
                    cell.isFuture && styles.cellFuture,
                    !cell.isFuture && !done && styles.cellEmpty,
                    done && styles.cellDone,
                    isToday && styles.cellToday,
                  ]}
                />
              );
            })}
          </View>
        ))}

        {/* Legend */}
        <View style={styles.legend}>
          <Text style={styles.legendText}>Less</Text>
          <View style={[styles.cell, styles.cellEmpty]} />
          <View style={[styles.cell, styles.cellDone]} />
          <Text style={styles.legendText}>More</Text>
        </View>
      </View>
    );
  },
  (prev, next) => areCompletionsEqual(prev.completions, next.completions),
);
CompletionCalendar.displayName = 'CompletionCalendar';

const styles = StyleSheet.create({
  cell: {
    borderRadius: 3,
    height: CELL,
    width: CELL,
  },

  cellDone: {
    backgroundColor: Colors.success,
  },
  cellEmpty: {
    backgroundColor: Colors.border,
  },
  cellFuture: {
    backgroundColor: Colors.transparent,
  },
  cellToday: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },

  container: { gap: GAP },
  dayLabel: {
    color: Colors.textLight,
    fontSize: 9,
    fontWeight: '500',
    textAlign: 'right',
    width: 10,
  },

  dayLabelSpacer: { width: 16 },
  legend: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  legendText: {
    color: Colors.textLight,
    fontSize: 10,
  },
  monthCell: {
    alignItems: 'flex-start',
    width: CELL + GAP,
  },
  monthRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    marginBottom: 2,
  },

  monthText: {
    color: Colors.textLight,
    fontSize: 9,
    fontWeight: '600',
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: GAP,
  },
});
