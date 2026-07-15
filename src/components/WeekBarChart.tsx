import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Colors, CategoryColors } from '../constants/colors';
import { CompletedChallenge } from '../types';
import { CHALLENGES } from '../constants/challenges';
import { getWeekDates, getDayLabel, todayStr } from '../utils/date';

interface WeekBarChartProps {
  completions: CompletedChallenge[];
  /** Maximum bar height in points. Defaults to 30 (a medium challenge). */
  maxPoints?: number;
}

interface DayData {
  date: string;
  label: string;
  points: number;
  category?: string;
  isToday: boolean;
  isFuture: boolean;
  isCompleted: boolean;
}

const BAR_MAX_HEIGHT = 72;

const AnimatedBar: React.FC<{ data: DayData; maxPoints: number; delay: number }> = ({
  data,
  maxPoints,
  delay,
}) => {
  const heightAnim = useRef(new Animated.Value(0)).current;
  const fraction = data.points > 0 ? Math.min(data.points / maxPoints, 1) : 0;
  const targetHeight = Math.max(fraction * BAR_MAX_HEIGHT, data.isCompleted ? 6 : 0);

  useEffect(() => {
    Animated.timing(heightAnim, {
      toValue: targetHeight,
      duration: 500,
      delay,
      useNativeDriver: false,
    }).start();
  }, [targetHeight]);

  const barColor = data.isCompleted && data.category
    ? CategoryColors[data.category] ?? Colors.primary
    : data.isToday
    ? Colors.border
    : Colors.border;

  const opacity = data.isFuture ? 0.25 : 1;

  return (
    <View style={[styles.barColumn, { opacity }]}>
      {/* Point label above bar */}
      <Text style={styles.barPoints}>
        {data.isCompleted && data.points > 0 ? `+${data.points}` : ''}
      </Text>

      {/* Bar itself */}
      <View style={styles.barTrack}>
        <Animated.View
          style={[
            styles.barFill,
            {
              height: heightAnim,
              backgroundColor: barColor,
            },
          ]}
        />
      </View>

      {/* Day label */}
      <Text style={[styles.dayLabel, data.isToday && styles.dayLabelToday]}>
        {data.label}
      </Text>

      {/* Completion dot */}
      <View
        style={[
          styles.dot,
          data.isCompleted && styles.dotCompleted,
          data.isToday && !data.isCompleted && styles.dotToday,
        ]}
      />
    </View>
  );
};

const areCompletionsEqual = (a: CompletedChallenge[], b: CompletedChallenge[]) =>
  a.length === b.length && a.every((c, i) => c.date === b[i].date && c.challengeId === b[i].challengeId);

export const WeekBarChart: React.FC<WeekBarChartProps> = React.memo(({
  completions,
  maxPoints = 30,
}) => {
  const today = todayStr();
  const weekDates = getWeekDates();

  const completionMap = new Map(completions.map(c => [c.date, c]));

  const days: DayData[] = weekDates.map(date => {
    const completion = completionMap.get(date);
    const challenge = completion
      ? CHALLENGES.find(c => c.id === completion.challengeId)
      : undefined;

    const points = completion
      ? (completion.pointsEarned ?? 0) + (completion.bonusPoints ?? 0)
      : 0;

    return {
      date,
      label: getDayLabel(date),
      points,
      category: challenge?.category,
      isToday: date === today,
      isFuture: date > today,
      isCompleted: !!completion,
    };
  });

  const peak = Math.max(...days.map(d => d.points), maxPoints);

  return (
    <View style={styles.container}>
      <View style={styles.chart}>
        {days.map((day, i) => (
          <AnimatedBar
            key={day.date}
            data={day}
            maxPoints={peak}
            delay={i * 60}
          />
        ))}
      </View>
    </View>
  );
}, (prev, next) =>
  prev.maxPoints === next.maxPoints &&
  areCompletionsEqual(prev.completions, next.completions));

const styles = StyleSheet.create({
  container: {
    paddingTop: 4,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: BAR_MAX_HEIGHT + 60,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barPoints: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.streak,
    height: 14,
    textAlign: 'center',
  },
  barTrack: {
    width: 24,
    height: BAR_MAX_HEIGHT,
    justifyContent: 'flex-end',
    backgroundColor: Colors.border,
    borderRadius: 6,
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 6,
  },
  dayLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: Colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  dayLabelToday: {
    color: Colors.primary,
    fontWeight: '700',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  dotCompleted: {
    backgroundColor: Colors.success,
  },
  dotToday: {
    backgroundColor: Colors.primary,
  },
});
