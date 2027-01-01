import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors, CategoryColors } from '../constants/colors';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { useChapterStore } from '../store/chapterStore';
import { CHAPTER_MAP } from '../constants/chapters';
import {
  deleteAccount,
  RecentSignInRequiredError,
  signOut,
  updateUserPreferences,
} from '../services/authService';
import { shareExport } from '../services/dataExportService';
import { lightImpact, heavyImpact, selectionClick } from '../utils/haptics';
import { useLanguage, LANGUAGES } from '../hooks/useLanguage';
import { useTheme } from '../theme/ThemeContext';
import {
  scheduleDailyReminder,
  cancelNotifications,
  getNotificationsEnabled,
  getNotificationHour,
  getNotificationPermission,
  DEFAULT_REMINDER_HOUR,
} from '../services/notificationService';
import { Card } from '../components/Card';
import { CategoryPill } from '../components/CategoryPill';
import { Button } from '../components/Button';
import { COPY } from '../constants/microcopy';
import { summarizeProgress } from '../services/progressService';
import { Category } from '../types';
import { isPublicDemo } from '../services/publicDemo';
import { ALL_CATEGORIES } from '../constants/categories';
import { confirm, showMessage } from '../utils/dialog';

const REMINDER_HOURS = [7, 8, 9, 12, 18, 19, 20];

export const ProfileScreen: React.FC = () => {
  const publicDemo = isPublicDemo();
  const navigation = useNavigation<any>();
  const { user, profile, updatePreferences, signOut: clearAuth } = useAuthStore();
  const { allCompletions, streak, currentStreak } = useChallengeStore();
  const { activeChapter } = useChapterStore();
  const activeChapterDef = activeChapter ? CHAPTER_MAP[activeChapter.chapterId] : null;
  const totals = useMemo(() => summarizeProgress(allCompletions, streak), [allCompletions, streak]);

  const [selectedCats, setSelectedCats] = useState<Category[]>(profile?.preferredCategories ?? []);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsChanged, setPrefsChanged] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [notifHour, setNotifHour] = useState(DEFAULT_REMINDER_HOUR);
  const [notifLoading, setNotifLoading] = useState(false);
  const [permDenied, setPermDenied] = useState(false);

  // Load current notification state
  useEffect(() => {
    (async () => {
      const [enabled, hour, perm] = await Promise.all([
        getNotificationsEnabled(),
        getNotificationHour(),
        getNotificationPermission(),
      ]);
      setNotifEnabled(enabled);
      setNotifHour(hour);
      setPermDenied(perm === 'denied');
    })();
  }, []);

  // ── Preferences ─────────────────────────────────────────────────────────

  const toggleCat = (cat: Category) => {
    const next = selectedCats.includes(cat)
      ? selectedCats.filter((c) => c !== cat)
      : [...selectedCats, cat];
    setSelectedCats(next);
    setPrefsChanged(true);
  };

  const savePrefs = async () => {
    if (!user) return;
    setSavingPrefs(true);
    try {
      await updateUserPreferences(user.uid, selectedCats);
      updatePreferences(selectedCats);
      setPrefsChanged(false);
      showMessage('Saved', 'Your preferences have been updated.');
    } catch {
      showMessage('Error', 'Could not save preferences. Please try again.');
    } finally {
      setSavingPrefs(false);
    }
  };

  // ── Notifications ────────────────────────────────────────────────────────

  const enableNotifications = async () => {
    setNotifLoading(true);
    try {
      const ok = await scheduleDailyReminder(notifHour);
      setNotifEnabled(ok);
      if (!ok) {
        setPermDenied(true);
        showMessage('Notifications blocked', COPY.notifications.permissionDenied);
      }
    } finally {
      setNotifLoading(false);
    }
  };

  const toggleNotifications = async (value: boolean) => {
    if (permDenied) {
      showMessage('Notifications blocked', COPY.notifications.permissionDenied);
      return;
    }
    if (!value) {
      setNotifLoading(true);
      try {
        await cancelNotifications();
        setNotifEnabled(false);
      } finally {
        setNotifLoading(false);
      }
      return;
    }

    // Pre-permission gate: when the OS prompt hasn't been shown yet, run an
    // in-app explainer first. Users who tap "Enable" here almost always
    // grant at the OS level; users who tap "Not now" preserve the ability
    // to be asked again later. Cold-firing the OS prompt without context
    // is the classic way to burn your one shot at getting permission.
    const perm = await getNotificationPermission();
    if (perm === 'undetermined') {
      const ok = await confirm({
        title: 'One gentle nudge a day',
        message: `A single notification at your chosen time — no marketing, no streaks-shaming, nothing else. You can turn it off any time.`,
        confirmLabel: 'Enable',
        cancelLabel: 'Not now',
      });
      if (!ok) return;
    }

    await enableNotifications();
  };

  const selectHour = async (hour: number) => {
    setNotifHour(hour);
    if (notifEnabled) {
      setNotifLoading(true);
      try {
        await scheduleDailyReminder(hour);
      } finally {
        setNotifLoading(false);
      }
    }
  };

  // ── Data ─────────────────────────────────────────────────────────────────

  const handleExportData = async () => {
    if (!user) return;
    selectionClick();
    try {
      await shareExport(user.uid);
    } catch {
      showMessage('Export error', 'Could not export your data. Please try again.');
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    heavyImpact();
    const ok = await confirm({
      title: 'Delete your account?',
      message:
        'This will permanently delete all your data including challenge history, streaks, achievements, and friends. This cannot be undone.',
      confirmLabel: 'Delete everything',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteAccount(user.uid);
    } catch (e) {
      if (e instanceof RecentSignInRequiredError) {
        showMessage(
          'Please sign in again first',
          'To protect your account, sign out, sign back in, and then delete it. Nothing has been deleted yet.',
        );
      } else {
        showMessage('Error', 'Could not delete account. Please try again.');
      }
    }
  };

  // ── Sign out ─────────────────────────────────────────────────────────────

  const handleSignOut = async () => {
    const ok = await confirm({
      title: 'Sign out',
      message: 'Are you sure you want to sign out?',
      confirmLabel: 'Sign out',
      destructive: true,
    });
    if (!ok) return;
    await signOut();
    clearAuth();
  };

  const { lang, setLanguage } = useLanguage();
  const { mode: themeMode, setMode: setThemeMode } = useTheme();
  const themeOptions: Array<{ code: 'system' | 'light' | 'dark'; label: string; emoji: string }> = [
    { code: 'system', label: 'System', emoji: '🌗' },
    { code: 'light', label: 'Light', emoji: '☀️' },
    { code: 'dark', label: 'Dark', emoji: '🌙' },
  ];
  const initial = (profile?.displayName || user?.displayName || 'U')[0].toUpperCase();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Avatar + stats ──────────────────────────────────────────── */}
      <Card elevated style={styles.profileCard}>
        <View style={styles.avatarRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.displayName}>
              {profile?.displayName || user?.displayName || 'Friend'}
            </Text>
            <Text style={styles.email}>{profile?.email || user?.email}</Text>
          </View>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{totals.totalCompleted}</Text>
            <Text style={styles.statLabel}>wins</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{currentStreak}</Text>
            <Text style={styles.statLabel}>streak</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{totals.totalPoints}</Text>
            <Text style={styles.statLabel}>points</Text>
          </View>
        </View>
      </Card>

      {/* ── Focus areas ─────────────────────────────────────────────── */}
      {!publicDemo && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {COPY.profile.focusTitle}
          </Text>
          <Text style={styles.sectionDesc}>{COPY.profile.focusDesc}</Text>
          <View style={styles.catGrid}>
            {ALL_CATEGORIES.map((cat) => (
              <CategoryPill
                key={cat}
                category={cat}
                selected={selectedCats.includes(cat)}
                onPress={() => toggleCat(cat)}
              />
            ))}
          </View>
          {selectedCats.length === 0 && <Text style={styles.allHint}>{COPY.profile.allHint}</Text>}
          {prefsChanged && (
            <Button
              title={COPY.profile.saveCta}
              onPress={savePrefs}
              loading={savingPrefs}
              variant="secondary"
            />
          )}
        </Card>
      )}

      {/* ── Friends ──────────────────────────────────────────────────── */}
      {!publicDemo && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Friends')}
          accessibilityRole="button"
          accessibilityLabel="👥FriendsShare streaks and cheer each other on› — opens friends"
        >
          <Card style={styles.chapterRow}>
            <Text style={styles.chapterRowEmoji}>👥</Text>
            <View style={styles.chapterRowText}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                Friends
              </Text>
              <Text style={styles.sectionDesc}>Share streaks and cheer each other on</Text>
            </View>
            <Text style={styles.chapterRowChevron}>›</Text>
          </Card>
        </TouchableOpacity>
      )}

      {/* ── Coach ────────────────────────────────────────────────────── */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('Coach')}
        accessibilityRole="button"
        accessibilityLabel="🧠CoachTalk through habits, plans, and motivation› — opens the coach"
      >
        <Card style={styles.chapterRow}>
          <Text style={styles.chapterRowEmoji}>🧠</Text>
          <View style={styles.chapterRowText}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Coach
            </Text>
            <Text style={styles.sectionDesc}>Talk through habits, plans, and motivation</Text>
          </View>
          <Text style={styles.chapterRowChevron}>›</Text>
        </Card>
      </TouchableOpacity>

      {/* ── Life Chapters ───────────────────────────────────────────── */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('Chapters')}
        accessibilityRole="button"
        accessibilityLabel={`${activeChapterDef?.emoji ?? '🧘'}Life Chapters${
          activeChapterDef
            ? `In progress · ${activeChapterDef.title}`
            : 'Start a themed multi-day journey'
        }› — opens Life Chapters`}
      >
        <Card style={styles.chapterRow}>
          <Text style={styles.chapterRowEmoji}>{activeChapterDef?.emoji ?? '🧭'}</Text>
          <View style={styles.chapterRowText}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Life Chapters
            </Text>
            <Text style={styles.sectionDesc}>
              {activeChapterDef
                ? `In progress · ${activeChapterDef.title}`
                : 'Start a themed multi-day journey'}
            </Text>
          </View>
          <Text style={styles.chapterRowChevron}>›</Text>
        </Card>
      </TouchableOpacity>

      {!publicDemo && (
        <>
          {/* ── Daily reminder ───────────────────────────────────────────── */}
          <Card style={styles.section}>
            <View style={styles.notifHeader}>
              <View style={styles.notifHeaderText}>
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  {COPY.profile.notificationsTitle}
                </Text>
                <Text style={styles.sectionDesc}>{COPY.profile.notificationsDesc}</Text>
              </View>
              <Switch
                value={notifEnabled}
                onValueChange={toggleNotifications}
                accessibilityLabel={COPY.profile.notificationsTitle}
                disabled={notifLoading || permDenied}
                trackColor={{ false: Colors.border, true: Colors.primary }}
                thumbColor={Colors.white}
              />
            </View>

            {notifEnabled && !permDenied && (
              <View style={styles.timeGrid}>
                {REMINDER_HOURS.map((hour) => {
                  const selected = notifHour === hour;
                  return (
                    <TouchableOpacity
                      key={hour}
                      onPress={() => selectHour(hour)}
                      style={[styles.timePill, selected && styles.timePillSelected]}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel={`Set reminder to ${hour}`}
                      accessibilityState={{ selected }}
                    >
                      <Text style={[styles.timePillText, selected && styles.timePillTextSelected]}>
                        {COPY.notifications.timeLabels[hour]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {permDenied && (
              <Text style={styles.permDeniedText}>{COPY.notifications.permissionDenied}</Text>
            )}

            {notifEnabled && !permDenied && (
              <Text style={styles.notifStatus}>{COPY.notifications.enabledMsg}</Text>
            )}
          </Card>

          {/* ── Appearance ───────────────────────────────────────────────── */}
          <Card style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Appearance
            </Text>
            <View style={styles.langGrid}>
              {themeOptions.map((opt) => (
                <TouchableOpacity
                  key={opt.code}
                  onPress={() => {
                    selectionClick();
                    setThemeMode(opt.code);
                  }}
                  style={[styles.langPill, themeMode === opt.code && styles.langPillActive]}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={`${opt.label} theme`}
                  accessibilityState={{ selected: themeMode === opt.code }}
                >
                  <Text
                    style={[
                      styles.langPillText,
                      themeMode === opt.code && styles.langPillTextActive,
                    ]}
                  >
                    {opt.emoji} {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* ── Language ─────────────────────────────────────────────────── */}
          <Card style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Language
            </Text>
            <View style={styles.langGrid}>
              {LANGUAGES.map((l) => (
                <TouchableOpacity
                  key={l.code}
                  onPress={() => {
                    selectionClick();
                    setLanguage(l.code);
                  }}
                  style={[styles.langPill, lang === l.code && styles.langPillActive]}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={l.label}
                  accessibilityState={{ selected: lang === l.code }}
                >
                  <Text style={[styles.langPillText, lang === l.code && styles.langPillTextActive]}>
                    {l.nativeLabel}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* ── Data ─────────────────────────────────────────────────────── */}
          <Card style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Data
            </Text>
            <TouchableOpacity
              onPress={handleExportData}
              style={styles.dataRow}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Export my data"
            >
              <Text style={styles.dataRowEmoji}>📦</Text>
              <View style={styles.dataRowText}>
                <Text style={styles.dataRowLabel}>Export my data</Text>
                <Text style={styles.dataRowDesc}>Download a JSON copy of all your data</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
            <View style={styles.divider} />
            <TouchableOpacity
              onPress={handleDeleteAccount}
              style={styles.dataRow}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Delete account"
            >
              <Text style={styles.dataRowEmoji}>🗑️</Text>
              <View style={styles.dataRowText}>
                <Text style={[styles.dataRowLabel, { color: Colors.streak }]}>Delete account</Text>
                <Text style={styles.dataRowDesc}>Permanently remove all your data</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          </Card>
        </>
      )}

      {/* ── About ────────────────────────────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {COPY.profile.aboutTitle}
        </Text>
        <Text style={styles.aboutText}>{COPY.profile.aboutText}</Text>
        <View style={styles.aboutRow}>
          <Text style={styles.version}>{COPY.profile.version}</Text>
          <Text style={styles.heart}>{COPY.profile.heart}</Text>
        </View>
      </Card>

      {/* ── Sign out ─────────────────────────────────────────────────── */}
      {!publicDemo && (
        <TouchableOpacity
          onPress={() => {
            lightImpact();
            handleSignOut();
          }}
          style={styles.signOutBtn}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
        >
          <Text style={styles.signOutText}>{COPY.profile.signOut}</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

/* eslint-disable react-native/sort-styles -- historical grouping preserved for readability */
const styles = StyleSheet.create({
  container: { backgroundColor: Colors.background, flex: 1 },
  content: { gap: 16, padding: 20, paddingBottom: 48 },

  profileCard: { gap: 20 },
  avatarRow: { alignItems: 'center', flexDirection: 'row', gap: 16 },
  avatar: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 20,
    height: 60,
    justifyContent: 'center',
    width: 60,
  },
  avatarText: { color: Colors.white, fontSize: 24, fontWeight: '700' },
  profileInfo: { flex: 1, gap: 4 },
  displayName: { color: Colors.text, fontSize: 20, fontWeight: '700' },
  email: { color: Colors.textSecondary, fontSize: 14 },

  statsRow: {
    backgroundColor: Colors.cardAlt,
    borderRadius: 14,
    flexDirection: 'row',
    padding: 16,
  },
  stat: { alignItems: 'center', flex: 1, gap: 4 },
  statDivider: { backgroundColor: Colors.border, marginHorizontal: 8, width: 1 },
  statValue: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  section: { gap: 12 },
  sectionTitle: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  divider: { backgroundColor: Colors.border, height: 1, marginLeft: 0 },
  chevron: { color: Colors.textLight, fontSize: 20, fontWeight: '300' },

  chapterRow: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  chapterRowEmoji: { fontSize: 28 },
  chapterRowText: { flex: 1, gap: 3 },
  chapterRowChevron: { color: Colors.textLight, fontSize: 24, fontWeight: '300' },
  sectionDesc: { color: Colors.textSecondary, fontSize: 14, lineHeight: 20 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  allHint: { color: Colors.textLight, fontSize: 13, fontStyle: 'italic' },

  // Notification section
  notifHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  notifHeaderText: { flex: 1, gap: 4 },
  timeGrid: { gap: 8 },
  timePill: {
    backgroundColor: Colors.cardAlt,
    borderColor: Colors.border,
    borderRadius: 10,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  timePillSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  timePillText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  timePillTextSelected: {
    color: Colors.white,
    fontWeight: '700',
  },
  notifStatus: {
    color: Colors.success,
    fontSize: 13,
    fontWeight: '600',
  },
  permDeniedText: {
    color: Colors.textLight,
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 20,
  },

  aboutText: { color: Colors.textSecondary, fontSize: 14, lineHeight: 22 },
  aboutRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  version: { color: Colors.textLight, fontSize: 13 },
  heart: { color: Colors.textSecondary, fontSize: 13 },

  signOutBtn: { alignItems: 'center', marginTop: 4, paddingVertical: 16 },
  signOutText: { color: Colors.textSecondary, fontSize: 15, fontWeight: '600' },

  dataRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  dataRowEmoji: { fontSize: 22 },
  dataRowText: { flex: 1, gap: 2 },
  dataRowLabel: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  dataRowDesc: { color: Colors.textSecondary, fontSize: 13 },

  langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  langPill: {
    backgroundColor: Colors.cardAlt,
    borderColor: Colors.border,
    borderRadius: 100,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  langPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  langPillText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  langPillTextActive: {
    color: Colors.white,
  },
});
