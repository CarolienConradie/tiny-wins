import React, { useEffect, useRef, useState } from 'react';
import { Text, TextStyle, StyleProp } from 'react-native';

interface AnimatedCounterProps {
  target: number;
  duration?: number;
  style?: StyleProp<TextStyle>;
}

/**
 * Counts up from 0 to `target` over `duration` ms with an ease-out curve.
 * Uses requestAnimationFrame so it stays smooth on JS-thread-heavy screens.
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  target,
  duration = 900,
  style,
}) => {
  const [display, setDisplay] = useState(0);
  const startTime = useRef<number | null>(null);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (target === 0) return;
    const animate = (ts: number) => {
      if (!startTime.current) startTime.current = ts;
      const elapsed  = ts - startTime.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased    = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * target));
      if (progress < 1) raf.current = requestAnimationFrame(animate);
    };
    raf.current = requestAnimationFrame(animate);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [target, duration]);

  return <Text style={style}>{display}</Text>;
};
