import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';
import { CompletedChallenge } from '../types';
import { getWeekDates, getDayLabel, todayStr } from '../utils/date';

interface WeekGridProps {
  completions: CompletedChallenge[];
}

const areCompletionsEqual = (a: CompletedChallenge[], b: CompletedChallenge[]) =>
  a.length === b.length && a.every((c, i) => c.date === b[i].date && c.challengeId === b[i].challengeId);

export const WeekGrid: React.FC<WeekGridProps> = React.memo(({ completions }) => {
  const weekDates = getWeekDates();
  const completedDates = new Set(completions.map(c => c.date));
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
}, (prev, next) => areCompletionsEqual(prev.completions, next.completions));

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  dayColumn: {
    alignItems: 'center',
    gap: 6,
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dayLabelToday: {
    color: Colors.primary,
    fontWeight: '700',
  },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCompleted: {
    backgroundColor: Colors.success,
  },
  dotToday: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.card,
  },
  dotFuture: {
    backgroundColor: Colors.border,
    opacity: 0.4,
  },
  check: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
