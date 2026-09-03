import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';
import { CompletedChallenge } from '../types';
import { getWeekDates, getDayLabel, todayStr } from '../utils/date';

interface WeekGridProps {
  completions: CompletedChallenge[];
}

const areCompletionsEqual = (a: CompletedChallenge[], b: CompletedChallenge[]) =>
  a.length === b.length &&
  a.every((c, i) => c.date === b[i].date && c.challengeId === b[i].challengeId);

export const WeekGrid: React.FC<WeekGridProps> = React.memo(
  ({ completions }) => {
    const weekDates = getWeekDates();
    const completedDates = new Set(completions.map((c) => c.date));
    const today = todayStr();

    return (
      <View style={styles.container}>
        {weekDates.map((date) => {
          const isCompleted = completedDates.has(date);
          const isToday = date === today;
          const isFuture = date > today;

          return (
            <View key={date} style={styles.dayColumn}>
              <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>
                {getDayLabel(date)}
              </Text>
              <View
                style={[
                  styles.dot,
                  isCompleted && styles.dotCompleted,
                  isToday && !isCompleted && styles.dotToday,
                  isFuture && styles.dotFuture,
                ]}
              >
                {isCompleted && <Text style={styles.check}>✓</Text>}
              </View>
            </View>
          );
        })}
      </View>
    );
  },
  (prev, next) => areCompletionsEqual(prev.completions, next.completions),
);
WeekGrid.displayName = 'WeekGrid';

const styles = StyleSheet.create({
  check: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  container: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayColumn: {
    alignItems: 'center',
    gap: 6,
  },
  dayLabel: {
    color: Colors.textLight,
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  dayLabelToday: {
    color: Colors.primary,
    fontWeight: '700',
  },
  dot: {
    alignItems: 'center',
    backgroundColor: Colors.border,
    borderRadius: 10,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  dotCompleted: {
    backgroundColor: Colors.success,
  },
  dotFuture: {
    backgroundColor: Colors.border,
    opacity: 0.4,
  },
  dotToday: {
    backgroundColor: Colors.card,
    borderColor: Colors.primary,
    borderWidth: 2,
  },
});
