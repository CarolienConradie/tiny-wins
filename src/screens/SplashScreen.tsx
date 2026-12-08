import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Platform } from 'react-native';
import { USE_NATIVE_DRIVER } from '../utils/platform';
import { Colors } from '../constants/colors';
import { SPLASH_FADE_MS, SPLASH_SAFETY_MS, SPLASH_VISIBLE_MS } from '../constants/timing';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: SPLASH_VISIBLE_MS,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 80,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      onFinish();
    };

    const fadeTimer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: SPLASH_FADE_MS,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start(finish);
    }, SPLASH_VISIBLE_MS);

    // react-native-web occasionally never fires the animation-end callback,
    // leaving the app stuck on an invisible splash — this safety timer
    // advances regardless; the `finished` guard keeps it idempotent.
    const safetyTimer = Platform.OS === 'web' ? setTimeout(finish, SPLASH_SAFETY_MS) : null;

    return () => {
      clearTimeout(fadeTimer);
      if (safetyTimer) clearTimeout(safetyTimer);
    };
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity, transform: [{ scale }] }]}>
        <Text style={styles.emoji}>🌱</Text>
        <Text style={styles.title}>TinyWins</Text>
        <Text style={styles.subtitle}>small steps, big life</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: Colors.background,
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    gap: 8,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 12,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 16,
    fontWeight: '400',
    letterSpacing: 0.5,
  },
  title: {
    color: Colors.text,
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
});
