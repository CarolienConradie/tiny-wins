import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Colors } from '../constants/colors';
import { getXPProgress } from '../services/xpService';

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
          {progress.rangeXP - progress.levelXP} XP to {
            (() => {
              const { XP_LEVELS } = require('../constants/xp');
              const next = XP_LEVELS[progress.level.level]; // index = level (0-based offset)
              return next ? `${next.emoji} ${next.title}` : 'next level';
            })()
          }
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levelLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  levelEmoji: {
    fontSize: 28,
  },
  levelTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.2,
  },
  levelSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  levelRight: {
    alignItems: 'flex-end',
  },
  xpLabel: {
    fontSize: 13,
  },
  xpCurrent: {
    fontWeight: '700',
    color: Colors.text,
    fontSize: 15,
  },
  xpDivider: {
    color: Colors.textLight,
  },
  xpNext: {
    color: Colors.textSecondary,
  },
  maxLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.streak,
  },
  track: {
    height: 10,
    backgroundColor: Colors.border,
    borderRadius: 5,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 5,
  },
  nextHint: {
    fontSize: 12,
    color: Colors.textLight,
    textAlign: 'right',
  },
});
