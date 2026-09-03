import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Colors } from '../constants/colors';
import { getXPProgress } from '../services/xpService';
import { XP_LEVELS } from '../constants/xp';

interface XPBarProps {
  totalXP: number;
}

export const XPBar: React.FC<XPBarProps> = ({ totalXP }) => {
  const progress = getXPProgress(totalXP);
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: progress.fraction,
      duration: 800,
      delay: 200,
      useNativeDriver: false,
    }).start();
  }, [progress.fraction]);

  return (
    <View style={styles.container}>
      {/* Level label row */}
      <View style={styles.labelRow}>
        <View style={styles.levelLeft}>
          <Text style={styles.levelEmoji}>{progress.level.emoji}</Text>
          <View>
            <Text style={styles.levelTitle}>{progress.level.title}</Text>
            <Text style={styles.levelSub}>Level {progress.level.level}</Text>
          </View>
        </View>
        <View style={styles.levelRight}>
          {progress.isMaxLevel ? (
            <Text style={styles.maxLabel}>Max level 🌟</Text>
          ) : (
            <Text style={styles.xpLabel}>
              <Text style={styles.xpCurrent}>{progress.levelXP}</Text>
              <Text style={styles.xpDivider}> / </Text>
              <Text style={styles.xpNext}>{progress.rangeXP} XP</Text>
            </Text>
          )}
        </View>
      </View>

      {/* Bar track */}
      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            {
              width: widthAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>

      {/* Next level hint */}
      {!progress.isMaxLevel && (
        <Text style={styles.nextHint}>
          {progress.rangeXP - progress.levelXP} XP to{' '}
          {(() => {
            const next = XP_LEVELS[progress.level.level - 1];
            return next ? `${next.emoji} ${next.title}` : 'next level';
          })()}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  fill: {
    backgroundColor: Colors.primary,
    borderRadius: 5,
    height: '100%',
  },
  labelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  levelEmoji: {
    fontSize: 28,
  },
  levelLeft: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  levelRight: {
    alignItems: 'flex-end',
  },
  levelSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  levelTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  maxLabel: {
    color: Colors.streak,
    fontSize: 13,
    fontWeight: '700',
  },
  nextHint: {
    color: Colors.textLight,
    fontSize: 12,
    textAlign: 'right',
  },
  track: {
    backgroundColor: Colors.border,
    borderRadius: 5,
    height: 10,
    overflow: 'hidden',
  },
  xpCurrent: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  xpDivider: {
    color: Colors.textLight,
  },
  xpLabel: {
    fontSize: 13,
  },
  xpNext: {
    color: Colors.textSecondary,
  },
});
