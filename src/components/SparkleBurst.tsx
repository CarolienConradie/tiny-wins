import React, { useEffect, useMemo, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { USE_NATIVE_DRIVER } from '../utils/platform';
import { Colors } from '../constants/colors';

const PARTICLES = ['✦', '⭐', '✨', '·', '✦', '⭐', '·', '✨'];

const Particle: React.FC<{ symbol: string; delay: number; offsetX: number }> = ({
  symbol,
  delay,
  offsetX,
}) => {
  const y = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(y, {
          toValue: -70 - Math.random() * 50,
          duration: 1400,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.timing(opacity, { toValue: 0, duration: 400, useNativeDriver: USE_NATIVE_DRIVER }),
    ]).start();
  }, []);

  return (
    <Animated.Text
      style={[
        styles.particle,
        { opacity, transform: [{ translateY: y }, { translateX: offsetX }] },
      ]}
    >
      {symbol}
    </Animated.Text>
  );
};

/** Bursts small sparkle glyphs upward — sits over the completion check circle. */
export const SparkleBurst: React.FC = () => {
  const offsets = useMemo(() => PARTICLES.map(() => (Math.random() - 0.5) * 100), []);
  return (
    <View style={styles.container} pointerEvents="none">
      {PARTICLES.map((sym, i) => (
        <Particle key={i} symbol={sym} delay={i * 80} offsetX={offsets[i]} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    height: '100%',
    justifyContent: 'center',
    position: 'absolute',
    width: '100%',
  },
  particle: {
    color: Colors.streak,
    fontSize: 16,
    position: 'absolute',
  },
});
