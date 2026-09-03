import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { USE_NATIVE_DRIVER } from '../utils/platform';
import { Colors } from '../constants/colors';
import { AchievementDef } from '../types';
import { formatDate } from '../utils/date';

interface AchievementCardProps {
  def: AchievementDef;
  unlockedAt?: string; // ISO timestamp — if absent, locked state is shown
  isNew?: boolean; // pulse animation when just unlocked
}

export const AchievementCard: React.FC<AchievementCardProps> = ({
  def,
  unlockedAt,
  isNew = false,
}) => {
  const unlocked = !!unlockedAt;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isNew) return;
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 500,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      { iterations: 3 },
    ).start();
  }, [isNew]);

  return (
    <Animated.View
      style={[
        styles.card,
        unlocked ? styles.cardUnlocked : styles.cardLocked,
        isNew && { transform: [{ scale: pulseAnim }] },
      ]}
      accessibilityLabel={`${unlocked ? 'Unlocked' : 'Locked'} achievement: ${def.name}. ${def.description}${unlocked ? '. +' + def.xpBonus + ' XP' : ''}`}
      accessibilityRole="text"
    >
      {/* Badge */}
      <View style={[styles.badge, unlocked ? styles.badgeUnlocked : styles.badgeLocked]}>
        <Text style={[styles.emoji, !unlocked && styles.emojiLocked]}>
          {unlocked ? def.emoji : '🔒'}
        </Text>
      </View>

      {/* Text */}
      <View style={styles.textBlock}>
        <Text style={[styles.name, !unlocked && styles.nameLocked]} numberOfLines={1}>
          {def.name}
        </Text>
        <Text style={[styles.description, !unlocked && styles.descLocked]} numberOfLines={2}>
          {def.description}
        </Text>
        {unlocked && unlockedAt && (
          <Text style={styles.date}>Earned {formatDate(unlockedAt.split('T')[0])}</Text>
        )}
      </View>

      {/* XP bonus chip */}
      {unlocked && (
        <View style={styles.xpChip}>
          <Text style={styles.xpChipText}>+{def.xpBonus}</Text>
          <Text style={styles.xpChipStar}>⭐</Text>
        </View>
      )}

      {/* New badge */}
      {isNew && (
        <View style={styles.newBadge}>
          <Text style={styles.newBadgeText}>NEW</Text>
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    borderRadius: 14,
    flexShrink: 0,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  badgeLocked: {
    backgroundColor: Colors.border,
  },
  badgeUnlocked: {
    backgroundColor: Colors.successLight,
  },

  card: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    position: 'relative',
  },
  cardLocked: {
    backgroundColor: Colors.cardAlt,
    borderColor: Colors.border,
    opacity: 0.65,
  },
  cardUnlocked: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
  },
  date: {
    color: Colors.textLight,
    fontSize: 11,
    marginTop: 2,
  },
  descLocked: {
    color: Colors.textLight,
  },

  description: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  emoji: {
    fontSize: 22,
  },
  emojiLocked: {
    fontSize: 18,
    opacity: 0.5,
  },
  name: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  nameLocked: {
    color: Colors.textSecondary,
  },
  newBadge: {
    backgroundColor: Colors.primary,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    position: 'absolute',
    right: -6,
    top: -6,
  },

  newBadgeText: {
    color: Colors.white,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  xpChip: {
    alignItems: 'center',
    backgroundColor: Colors.streakLight,
    borderRadius: 8,
    flexDirection: 'row',
    flexShrink: 0,
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  xpChipStar: {
    fontSize: 11,
  },
  xpChipText: {
    color: Colors.streak,
    fontSize: 12,
    fontWeight: '700',
  },
});
