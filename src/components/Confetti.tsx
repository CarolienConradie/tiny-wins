import React, { useEffect, useRef, useState } from 'react';
import { Animated, AccessibilityInfo, Dimensions, StyleSheet, View } from 'react-native';
import { USE_NATIVE_DRIVER } from '../utils/platform';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const CONFETTI_COLORS = ['#F4A261', '#7C9A92', '#D4A574', '#8BBF9F', '#9BBDE0', '#B8A9D4'];
const CONFETTI_COUNT = 30;

interface ConfettiPiece {
  x: Animated.Value;
  y: Animated.Value;
  rotation: Animated.Value;
  color: string;
  size: number;
}

interface ConfettiProps {
  trigger: boolean;
}

export const Confetti: React.FC<ConfettiProps> = ({ trigger }) => {
  const [reduceMotion, setReduceMotion] = useState(false);
  const pieces = useRef<ConfettiPiece[]>([]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!trigger || reduceMotion) return;

    pieces.current = Array.from({ length: CONFETTI_COUNT }, () => ({
      x: new Animated.Value(Math.random() * SCREEN_WIDTH),
      y: new Animated.Value(-20),
      rotation: new Animated.Value(0),
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      size: 6 + Math.random() * 8,
    }));

    const animations = pieces.current.map((piece) =>
      Animated.parallel([
        Animated.timing(piece.y, {
          toValue: SCREEN_HEIGHT + 20,
          duration: 2000 + Math.random() * 1500,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(piece.rotation, {
          toValue: Math.random() * 6 - 3,
          duration: 1000 + Math.random() * 1000,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    Animated.stagger(50, animations).start();
  }, [trigger, reduceMotion]);

  if (!trigger || reduceMotion || pieces.current.length === 0) return null;

  return (
    <View style={styles.container} pointerEvents="none" accessibilityElementsHidden>
      {pieces.current.map((piece, i) => (
        <Animated.View
          key={i}
          style={[
            styles.piece,
            {
              left: piece.x,
              top: piece.y,
              width: piece.size,
              height: piece.size * 0.6,
              backgroundColor: piece.color,
              borderRadius: 2,
              transform: [
                {
                  rotate: piece.rotation.interpolate({
                    inputRange: [-3, 3],
                    outputRange: ['-180deg', '180deg'],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
  },
  piece: {
    position: 'absolute',
  },
});
