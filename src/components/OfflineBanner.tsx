import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, Platform } from 'react-native';
import { Colors } from '../constants/colors';

let isDemoMode = false;
export const setDemoMode = (v: boolean) => { isDemoMode = v; };
export const getDemoMode = () => isDemoMode;

export const OfflineBanner: React.FC<{ visible: boolean }> = ({ visible }) => {
  const translateY = useRef(new Animated.Value(-60)).current;
  const show = visible || isDemoMode;

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: show ? 0 : -60,
      friction: 10,
      tension: 80,
      useNativeDriver: true,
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
          ? 'Demo mode — changes won\'t be saved'
          : 'You\'re offline — changes will sync when connected'}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    backgroundColor: Colors.textLight,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  text: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
