import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Colors } from '../constants/colors';
import { AchievementDef } from '../types';
import { formatDate } from '../utils/date';

interface AchievementCardProps {
  def: AchievementDef;
  unlockedAt?: string;   // ISO timestamp — if absent, locked state is shown
  isNew?: boolean;       // pulse animation when just unlocked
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
        Animated.timing(pulseAnim, { toValue: 1.06, duration: 500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 500, useNativeDriver: true }),
      ]),
      { iterations: 3 }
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
          <Text style={styles.date}>
            Earned {formatDate(unlockedAt.split('T')[0])}
          </Text>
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
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    borderWidth: 1.5,
    position: 'relative',
  },
  cardUnlocked: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
  },
  cardLocked: {
    backgroundColor: Colors.cardAlt,
    borderColor: Colors.border,
    opacity: 0.65,
  },

  badge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  badgeUnlocked: {
    backgroundColor: Colors.successLight,
  },
  badgeLocked: {
    backgroundColor: Colors.border,
  },
  emoji: {
    fontSize: 22,
  },
  emojiLocked: {
    fontSize: 18,
    opacity: 0.5,
  },

  textBlock: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.1,
  },
  nameLocked: {
    color: Colors.textSecondary,
  },
  description: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  descLocked: {
    color: Colors.textLight,
  },
  date: {
    fontSize: 11,
    color: Colors.textLight,
    marginTop: 2,
  },

  xpChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.streakLight,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 2,
    flexShrink: 0,
  },
  xpChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.streak,
  },
  xpChipStar: {
    fontSize: 11,
  },

  newBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: Colors.primary,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  newBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: 0.5,
  },
});
