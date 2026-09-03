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
    alignItems: 'center',
    backgroundColor: Colors.streakLight,
    borderRadius: 12,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  count: {
    color: Colors.streak,
    fontSize: 16,
    fontWeight: '700',
  },
  countLg: { fontSize: 24 },
  countSm: { fontSize: 13 },
  emoji: { fontSize: 16 },
  emojiLg: { fontSize: 22 },
  emojiSm: { fontSize: 12 },
  label: {
    color: Colors.streak,
    fontSize: 13,
    fontWeight: '500',
    opacity: 0.8,
  },
  labelLg: { fontSize: 16 },
  lg: {
    borderRadius: 16,
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sm: {
    borderRadius: 8,
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});
