/**
 * Notification Service
 *
 * Schedules a daily challenge reminder at the user's chosen hour
 * plus a mid-week motivational nudge (Wednesday noon).
 *
 * Requires expo-notifications and a device/simulator that supports
 * local notifications (Android/iOS — not Expo Go web).
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COPY } from '../constants/microcopy';
import { assertWritable, getAppStorage } from './publicDemo';

const KEY_PERM = '@tw_notification_permission';
const KEY_HOUR = '@tw_notification_hour';
const KEY_ENABLED = '@tw_notifications_enabled';

export const DEFAULT_REMINDER_HOUR = 9;

// ─── Handler (call once at app start, before any notifications show) ──────

export const setupNotificationHandler = (): void => {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldPlaySound: false, // gentle — no sound by default
      shouldSetBadge: false,
      shouldShowList: true,
    }),
  });
};

// ─── Permission ───────────────────────────────────────────────────────────

export const requestNotificationPermission = async (): Promise<boolean> => {
  assertWritable('requestNotificationPermission');
  if (Platform.OS === 'web') return false;

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  if (existing === 'denied') return false;

  const { status } = await Notifications.requestPermissionsAsync();
  const granted = status === 'granted';
  await getAppStorage().setItem(KEY_PERM, granted ? 'granted' : 'denied');
  return granted;
};

export const getNotificationPermission = async (): Promise<
  'granted' | 'denied' | 'undetermined'
> => {
  if (Platform.OS === 'web') return 'denied';
  const { status } = await Notifications.getPermissionsAsync();
  return status as 'granted' | 'denied' | 'undetermined';
};

// ─── Schedule helpers ─────────────────────────────────────────────────────

const pickRandom = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

/** Schedule the daily reminder + a mid-week nudge. Clears previous schedule first. */
export const scheduleDailyReminder = async (
  hour: number = DEFAULT_REMINDER_HOUR,
): Promise<boolean> => {
  assertWritable('scheduleDailyReminder');
  if (Platform.OS === 'web') return false;

  const granted = await requestNotificationPermission();
  if (!granted) return false;

  // Clear all existing to avoid duplicates
  await Notifications.cancelAllScheduledNotificationsAsync();

  // Daily reminder at user's chosen hour
  await Notifications.scheduleNotificationAsync({
    content: {
      title: pickRandom(COPY.notifications.dailyTitles),
      body: pickRandom(COPY.notifications.dailyBodies),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute: 0,
    },
  });

  // Mid-week motivational nudge — Wednesday at noon
  const nudge = pickRandom(COPY.notifications.midweekNudges);
  await Notifications.scheduleNotificationAsync({
    content: { title: nudge.title, body: nudge.body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 4, // 1 = Sunday … 4 = Wednesday
      hour: 12,
      minute: 0,
    },
  });

  await getAppStorage().setItem(KEY_HOUR, String(hour));
  await getAppStorage().setItem(KEY_ENABLED, 'true');
  return true;
};

export const cancelNotifications = async (): Promise<void> => {
  assertWritable('cancelNotifications');
  await Notifications.cancelAllScheduledNotificationsAsync();
  await getAppStorage().setItem(KEY_ENABLED, 'false');
};

// ─── Persistence helpers ──────────────────────────────────────────────────

export const getNotificationHour = async (): Promise<number> => {
  const stored = await AsyncStorage.getItem(KEY_HOUR);
  return stored ? parseInt(stored, 10) : DEFAULT_REMINDER_HOUR;
};

export const getNotificationsEnabled = async (): Promise<boolean> => {
  const stored = await AsyncStorage.getItem(KEY_ENABLED);
  if (stored === null) return false; // not yet configured
  return stored === 'true';
};

/** On app launch: silently re-schedule if enabled (survives app reinstalls) */
export const initNotificationsOnLaunch = async (): Promise<void> => {
  assertWritable('initNotificationsOnLaunch');
  if (Platform.OS === 'web') return;
  try {
    const enabled = await getNotificationsEnabled();
    if (!enabled) return;
    const perm = await getNotificationPermission();
    if (perm !== 'granted') return;
    const hour = await getNotificationHour();
    // Re-schedule only if no notifications are currently pending
    const pending = await Notifications.getAllScheduledNotificationsAsync();
    if (pending.length === 0) await scheduleDailyReminder(hour);
  } catch {
    // Notifications are optional — never crash the app
  }
};
