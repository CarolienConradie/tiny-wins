import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, Platform } from 'react-native';
import { USE_NATIVE_DRIVER } from '../utils/platform';
import { Colors } from '../constants/colors';

let isDemoMode = false;
export const setDemoMode = (v: boolean) => {
  isDemoMode = v;
};
export const getDemoMode = () => isDemoMode;

export const OfflineBanner: React.FC<{ visible: boolean }> = ({ visible }) => {
  const translateY = useRef(new Animated.Value(-60)).current;
  const show = visible || isDemoMode;

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: show ? 0 : -60,
      friction: 10,
      tension: 80,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [show, translateY]);

  if (!show && !visible) return null;

  return (
    <Animated.View
      style={[styles.banner, { transform: [{ translateY }] }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
    >
      <Text style={styles.text}>
        {isDemoMode
          ? "Demo mode — changes won't be saved"
          : "You're offline — changes will sync when connected"}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  banner: {
    alignItems: 'center',
    backgroundColor: Colors.textLight,
    left: 0,
    paddingBottom: 10,
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 1000,
  },
  text: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
