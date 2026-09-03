import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { USE_NATIVE_DRIVER } from '../utils/platform';
import { Colors } from '../constants/colors';

interface SkeletonLineProps {
  width?: string | number;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

const SkeletonLine: React.FC<SkeletonLineProps> = ({
  width = '100%',
  height = 14,
  borderRadius = 7,
  style,
}) => {
  const shimmer = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 800, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shimmer, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        {
          height,
          borderRadius,
          backgroundColor: Colors.border,
          opacity: shimmer,
        },
        // width must be in a separate non-animated layer to avoid type conflict
        { width: width as any },
        style,
      ]}
    />
  );
};

/** Skeleton placeholder for the today's-challenge card on HomeScreen */
export const ChallengeSkeleton: React.FC = () => (
  <View style={styles.card}>
    {/* Category pill */}
    <SkeletonLine width={80} height={28} borderRadius={14} />
    {/* Emoji */}
    <SkeletonLine width={56} height={56} borderRadius={16} style={styles.emoji} />
    {/* Title */}
    <SkeletonLine width="85%" height={22} />
    <SkeletonLine width="60%" height={22} borderRadius={11} style={styles.titleSecond} />
    {/* Description */}
    <SkeletonLine width="100%" height={14} style={styles.desc} />
    <SkeletonLine width="80%" height={14} borderRadius={7} />
    {/* Pills */}
    <View style={styles.pillRow}>
      <SkeletonLine width={80} height={32} borderRadius={10} />
      <SkeletonLine width={80} height={32} borderRadius={10} />
    </View>
    {/* Button */}
    <SkeletonLine width="100%" height={52} borderRadius={16} style={styles.btn} />
  </View>
);

/** Generic single-line skeleton for any content area */
export const TextSkeleton: React.FC<{ lines?: number }> = ({ lines = 2 }) => (
  <View style={{ gap: 10 }}>
    {Array.from({ length: lines }).map((_, i) => (
      <SkeletonLine key={i} width={i === lines - 1 ? '65%' : '100%'} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  btn: { marginTop: 4 },
  card: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderRadius: 20,
    borderWidth: 1.5,
    elevation: 3,
    gap: 12,
    padding: 20,
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  desc: { marginTop: 4 },
  emoji: { marginVertical: 4 },
  pillRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  titleSecond: { marginTop: -4 },
});
