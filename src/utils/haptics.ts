import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Platform-safe haptics. expo-haptics is native-only, so these no-op on web
 * to keep the PWA build from throwing on button presses and completions.
 */

export const lightImpact = (): void => {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};

export const mediumImpact = (): void => {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
};

export const heavyImpact = (): void => {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
};

export const successNotify = (): void => {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
};

export const warningNotify = (): void => {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
};

export const selectionClick = (): void => {
  if (Platform.OS === 'web') return;
  Haptics.selectionAsync();
};
