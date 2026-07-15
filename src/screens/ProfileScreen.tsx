import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors, CategoryColors } from '../constants/colors';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { useChapterStore } from '../store/chapterStore';
import { CHAPTER_MAP } from '../constants/chapters';
import { signOut, updateUserPreferences } from '../services/authService';
import { deleteAllUserData, shareExport } from '../services/dataExportService';
import { lightImpact, heavyImpact, selectionClick } from '../utils/haptics';
import { useLanguage, LANGUAGES } from '../hooks/useLanguage';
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
import { Category } from '../types';

const ALL_CATEGORIES: Category[] = ['health', 'social', 'mindfulness', 'productivity', 'environment'];

const REMINDER_HOURS = [7, 8, 9, 12, 18, 20];

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, profile, updatePreferences, signOut: clearAuth } = useAuthStore();
  const { allCompletions, streak } = useChallengeStore();
  const { activeChapter } = useChapterStore();
  const activeChapterDef = activeChapter ? CHAPTER_MAP[activeChapter.chapterId] : null;

  const [selectedCats,   setSelectedCats]   = useState<Category[]>(profile?.preferredCategories ?? []);
  const [savingPrefs,    setSavingPrefs]     = useState(false);
  const [prefsChanged,   setPrefsChanged]    = useState(false);
  const [notifEnabled,   setNotifEnabled]    = useState(false);
  const [notifHour,      setNotifHour]       = useState(DEFAULT_REMINDER_HOUR);
  const [notifLoading,   setNotifLoading]    = useState(false);
  const [permDenied,     setPermDenied]      = useState(false);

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
      ? selectedCats.filter(c => c !== cat)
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
      Alert.alert('Saved', 'Your preferences have been updated.');
    } catch {
      Alert.alert('Error', 'Could not save preferences. Please try again.');
    } finally {
      setSavingPrefs(false);
    }
  };

  // ── Notifications ────────────────────────────────────────────────────────

  const toggleNotifications = async (value: boolean) => {
    if (permDenied) {
      Alert.alert('Notifications blocked', COPY.notifications.permissionDenied);
      return;
    }
    setNotifLoading(true);
    try {
      if (value) {
        const ok = await scheduleDailyReminder(notifHour);
        setNotifEnabled(ok);
        if (!ok) {
          setPermDenied(true);
          Alert.alert('Notifications blocked', COPY.notifications.permissionDenied);
        }
      } else {
        await cancelNotifications();
        setNotifEnabled(false);
      }
    } finally {
      setNotifLoading(false);
    }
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
      Alert.alert('Export error', 'Could not export your data. Please try again.');
    }
  };

  const handleDeleteAccount = () => {
    if (!user) return;
    heavyImpact();
    Alert.alert(
      'Delete your account?',
      'This will permanently delete all your data including challenge history, streaks, achievements, and friends. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete everything', style: 'destructive', onPress: async () => {
          try {
            await deleteAllUserData(user.uid);
            await signOut();
            clearAuth();
          } catch {
            Alert.alert('Error', 'Could not delete account. Please try again.');
          }
        }},
      ]
    );
  };

  // ── Sign out ─────────────────────────────────────────────────────────────

  const handleSignOut = () => {
    Alert.alert(
      'Sign out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => { await signOut(); clearAuth(); },
        },
      ]
    );
  };

  const { lang, setLanguage } = useLanguage();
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
            <Text style={styles.statValue}>{profile?.totalCompleted ?? 0}</Text>
            <Text style={styles.statLabel}>wins</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{streak?.current ?? 0}</Text>
            <Text style={styles.statLabel}>streak</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{profile?.totalPoints ?? 0}</Text>
            <Text style={styles.statLabel}>points</Text>
          </View>
        </View>
      </Card>

      {/* ── Focus areas ─────────────────────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>{COPY.profile.focusTitle}</Text>
        <Text style={styles.sectionDesc}>{COPY.profile.focusDesc}</Text>
        <View style={styles.catGrid}>
          {ALL_CATEGORIES.map(cat => (
            <CategoryPill
              key={cat}
              category={cat}
              selected={selectedCats.includes(cat)}
              onPress={() => toggleCat(cat)}
            />
          ))}
        </View>
        {selectedCats.length === 0 && (
          <Text style={styles.allHint}>{COPY.profile.allHint}</Text>
        )}
        {prefsChanged && (
          <Button
            title={COPY.profile.saveCta}
            onPress={savePrefs}
            loading={savingPrefs}
            variant="secondary"
          />
        )}
      </Card>

      {/* ── Friends ──────────────────────────────────────────────────── */}
      <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate('Friends')}>
        <Card style={styles.chapterRow}>
          <Text style={styles.chapterRowEmoji}>👥</Text>
          <View style={styles.chapterRowText}>
            <Text style={styles.sectionTitle}>Friends</Text>
            <Text style={styles.sectionDesc}>Share streaks and cheer each other on</Text>
          </View>
          <Text style={styles.chapterRowChevron}>›</Text>
        </Card>
      </TouchableOpacity>

      {/* ── Coach ────────────────────────────────────────────────────── */}
      <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate('Coach')}>
        <Card style={styles.chapterRow}>
          <Text style={styles.chapterRowEmoji}>🧠</Text>
          <View style={styles.chapterRowText}>
            <Text style={styles.sectionTitle}>Coach</Text>
            <Text style={styles.sectionDesc}>Talk through habits, plans, and motivation</Text>
          </View>
          <Text style={styles.chapterRowChevron}>›</Text>
        </Card>
      </TouchableOpacity>

      {/* ── Life Chapters ───────────────────────────────────────────── */}
      <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate('Chapters')}>
        <Card style={styles.chapterRow}>
          <Text style={styles.chapterRowEmoji}>{activeChapterDef?.emoji ?? '🧭'}</Text>
          <View style={styles.chapterRowText}>
            <Text style={styles.sectionTitle}>Life Chapters</Text>
            <Text style={styles.sectionDesc}>
              {activeChapterDef
                ? `In progress · ${activeChapterDef.title}`
                : 'Start a themed multi-day journey'}
            </Text>
          </View>
          <Text style={styles.chapterRowChevron}>›</Text>
        </Card>
      </TouchableOpacity>

      {/* ── Daily reminder ───────────────────────────────────────────── */}
      <Card style={styles.section}>
        <View style={styles.notifHeader}>
          <View style={styles.notifHeaderText}>
            <Text style={styles.sectionTitle}>{COPY.profile.notificationsTitle}</Text>
            <Text style={styles.sectionDesc}>{COPY.profile.notificationsDesc}</Text>
          </View>
          <Switch
            value={notifEnabled}
            onValueChange={toggleNotifications}
            disabled={notifLoading || permDenied}
            trackColor={{ false: Colors.border, true: Colors.primary }}
            thumbColor={Colors.white}
          />
        </View>

        {notifEnabled && !permDenied && (
          <View style={styles.timeGrid}>
            {REMINDER_HOURS.map(hour => {
              const selected = notifHour === hour;
              return (
                <TouchableOpacity
                  key={hour}
                  onPress={() => selectHour(hour)}
                  style={[styles.timePill, selected && styles.timePillSelected]}
                  activeOpacity={0.75}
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

      {/* ── Language ─────────────────────────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Language</Text>
        <View style={styles.langGrid}>
          {LANGUAGES.map(l => (
            <TouchableOpacity
              key={l.code}
              onPress={() => { selectionClick(); setLanguage(l.code); }}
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
        <Text style={styles.sectionTitle}>Data</Text>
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

      {/* ── About ────────────────────────────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>{COPY.profile.aboutTitle}</Text>
        <Text style={styles.aboutText}>{COPY.profile.aboutText}</Text>
        <View style={styles.aboutRow}>
          <Text style={styles.version}>{COPY.profile.version}</Text>
          <Text style={styles.heart}>{COPY.profile.heart}</Text>
        </View>
      </Card>

      {/* ── Sign out ─────────────────────────────────────────────────── */}
      <TouchableOpacity
        onPress={() => { lightImpact(); handleSignOut(); }}
        style={styles.signOutBtn}
        accessibilityRole="button"
        accessibilityLabel="Sign out"
      >
        <Text style={styles.signOutText}>{COPY.profile.signOut}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 48, gap: 16 },

  profileCard: { gap: 20 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Colors.white, fontSize: 24, fontWeight: '700' },
  profileInfo: { flex: 1, gap: 4 },
  displayName: { fontSize: 20, fontWeight: '700', color: Colors.text },
  email: { fontSize: 14, color: Colors.textSecondary },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.cardAlt,
    borderRadius: 14,
    padding: 16,
  },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statDivider: { width: 1, backgroundColor: Colors.border, marginHorizontal: 8 },
  statValue: { fontSize: 22, fontWeight: '700', color: Colors.text },
  statLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  section: { gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  divider: { height: 1, backgroundColor: Colors.border, marginLeft: 0 },
  chevron: { fontSize: 20, color: Colors.textLight, fontWeight: '300' },

  chapterRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  chapterRowEmoji: { fontSize: 28 },
  chapterRowText: { flex: 1, gap: 3 },
  chapterRowChevron: { fontSize: 24, color: Colors.textLight, fontWeight: '300' },
  sectionDesc: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  allHint: { fontSize: 13, color: Colors.textLight, fontStyle: 'italic' },

  // Notification section
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  notifHeaderText: { flex: 1, gap: 4 },
  timeGrid: { gap: 8 },
  timePill: {
    backgroundColor: Colors.cardAlt,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  timePillSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  timePillText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  timePillTextSelected: {
    color: Colors.white,
    fontWeight: '700',
  },
  notifStatus: {
    fontSize: 13,
    color: Colors.success,
    fontWeight: '600',
  },
  permDeniedText: {
    fontSize: 13,
    color: Colors.textLight,
    lineHeight: 20,
    fontStyle: 'italic',
  },

  aboutText: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22 },
  aboutRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  version: { fontSize: 13, color: Colors.textLight },
  heart: { fontSize: 13, color: Colors.textSecondary },

  signOutBtn: { alignItems: 'center', paddingVertical: 16, marginTop: 4 },
  signOutText: { fontSize: 15, color: Colors.textSecondary, fontWeight: '600' },

  dataRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12,
  },
  dataRowEmoji: { fontSize: 22 },
  dataRowText: { flex: 1, gap: 2 },
  dataRowLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  dataRowDesc: { fontSize: 13, color: Colors.textSecondary },

  langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  langPill: {
    backgroundColor: Colors.cardAlt,
    borderRadius: 100,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  langPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  langPillText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  langPillTextActive: {
    color: Colors.white,
  },
});
