import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';

interface StreakBadgeProps {
  streak: number;
  size?: 'sm' | 'md' | 'lg';
}

export const StreakBadge: React.FC<StreakBadgeProps> = ({ streak, size = 'md' }) => {
  const isSize = (s: string) => size === s;

  return (
    <View
      style={[styles.container, isSize('sm') && styles.sm, isSize('lg') && styles.lg]}
      accessibilityLabel={`${streak} day streak`}
      accessibilityRole="text"
    >
      <Text style={[styles.emoji, isSize('sm') && styles.emojiSm, isSize('lg') && styles.emojiLg]}>
        🔥
      </Text>
      <Text style={[styles.count, isSize('sm') && styles.countSm, isSize('lg') && styles.countLg]}>
        {streak}
      </Text>
      {!isSize('sm') && (
        <Text style={[styles.label, isSize('lg') && styles.labelLg]}>
          {streak === 1 ? 'day' : 'days'}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.streakLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
  },
  sm: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 2,
  },
  lg: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    gap: 6,
  },
  emoji: { fontSize: 16 },
  emojiSm: { fontSize: 12 },
  emojiLg: { fontSize: 22 },
  count: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.streak,
  },
  countSm: { fontSize: 13 },
  countLg: { fontSize: 24 },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.streak,
    opacity: 0.8,
  },
  labelLg: { fontSize: 16 },
});
