import React, { useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Animated,
} from 'react-native';
import { USE_NATIVE_DRIVER } from '../utils/platform';
import { useNavigation } from '@react-navigation/native';
import { Colors, CategoryColors, CategoryLightColors } from '../constants/colors';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { useChapterStore } from '../store/chapterStore';
import { getOrAssignDailyChallenge } from '../services/challengeEngine';
import {
  getTodayCompletion,
  getWeekCompletions,
  getAllCompletions,
} from '../services/challengeService';
import { getPreferences } from '../services/preferencesService';
import { getStreakRecord, getGraceDayStatus } from '../services/streakService';
import { buildPersonalizationProfile } from '../services/personalizationService';
import { generateInsights } from '../services/insightService';
import { Button } from '../components/Button';
import { StreakBadge } from '../components/StreakBadge';
import { CategoryPill } from '../components/CategoryPill';
import { ChallengeSkeleton } from '../components/SkeletonCard';
import { todayStr, getGreeting } from '../utils/date';
import { COPY } from '../constants/microcopy';
import { CHALLENGES } from '../constants/challenges';
import { CHAPTER_MAP } from '../constants/chapters';
import { getChapterProgress } from '../services/chapterService';
import { getDailyCoachingMessage } from '../services/aiService';
import { isDemoUid } from '../services/demoMode';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, profile, addPoints } = useAuthStore();
  const {
    todayChallenge,
    todayCompletion,
    weekCompletions,
    allCompletions,
    streak,
    isLoading,
    setTodayChallenge,
    setTodayCompletion,
    setWeekCompletions,
    setAllCompletions,
    setStreak,
    setLoading,
    aiCoachingMessage,
    aiCoachingDate,
    setAiCoachingMessage,
  } = useChallengeStore();
  const { activeChapter, completeChapter } = useChapterStore();

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadData = useCallback(async () => {
    if (!user) return;
    // Demo user — everything is seeded into the store by signInAsDemo. Skip
    // Firestore round-trips, which would return empty for the fake uid and
    // clobber the seeded streak / completions.
    if (isDemoUid(user.uid)) {
      setLoading(false);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
      return;
    }
    setLoading(true);
    try {
      const date = todayStr();

      // Load everything in parallel. Each fetch is wrapped so a failure yields
      // `{ ok: false }` rather than `null`/`[]` — otherwise a network blip on
      // launch would blank out the last-known state the user can still see.
      const settle = <T,>(p: Promise<T>) =>
        p.then((value) => ({ ok: true as const, value })).catch(() => ({ ok: false as const }));

      const [prefs, streakRecord, completion, week, all] = await Promise.all([
        settle(getPreferences(user.uid)),
        settle(getStreakRecord(user.uid)),
        settle(getTodayCompletion(user.uid)),
        settle(getWeekCompletions(user.uid)),
        settle(getAllCompletions(user.uid)),
      ]);

      if (streakRecord.ok) setStreak(streakRecord.value);
      if (completion.ok) setTodayCompletion(completion.value);
      if (week.ok) setWeekCompletions(week.value);
      if (all.ok) setAllCompletions(all.value);

      const history = all.ok ? all.value : allCompletions;
      const personalization = history.length > 0 ? buildPersonalizationProfile(history) : null;

      // Active Life Chapter biases the daily challenge toward its theme
      const chapterFocus = activeChapter
        ? (CHAPTER_MAP[activeChapter.chapterId]?.focusCategories ?? [])
        : [];

      // Assign today's challenge — local fallback if Firestore is unreachable
      let challenge;
      try {
        challenge = await getOrAssignDailyChallenge(
          user.uid,
          date,
          prefs.ok ? prefs.value : null,
          personalization,
          chapterFocus,
        );
      } catch {
        const seed = user.uid.charCodeAt(0) + new Date().getDate();
        challenge = CHALLENGES[seed % CHALLENGES.length];
      }
      setTodayChallenge(challenge);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    } catch (e) {
      console.warn('HomeScreen load error:', e);
    } finally {
      setLoading(false);
    }
  }, [user, activeChapter?.chapterId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isCompleted = !!todayCompletion;
  const currentStreak = streak?.current ?? 0;
  // Grace-day banner is a save-the-streak nudge: user last completed 2 days
  // ago, so today is the final chance before the streak resets. Only shows
  // when the streak is worth saving (≥3 days) and today isn't already done.
  const graceStatus = getGraceDayStatus(streak, todayStr());
  const showGraceBanner = graceStatus === 'at_risk' && currentStreak >= 3 && !isCompleted;
  const categoryColor = todayChallenge ? CategoryColors[todayChallenge.category] : Colors.primary;
  const categoryLight = todayChallenge
    ? CategoryLightColors[todayChallenge.category]
    : Colors.cardAlt;

  const personalizationProfile = useMemo(
    () => (allCompletions.length > 0 ? buildPersonalizationProfile(allCompletions) : null),
    [allCompletions],
  );

  // Fetch AI coaching message once per day, after challenge is assigned.
  // Declared after personalizationProfile so its useMemo is available; the
  // effect fires when the challenge, streak, or personalization changes.
  useEffect(() => {
    const today = todayStr();
    if (!todayChallenge || aiCoachingDate === today) return;
    getDailyCoachingMessage(todayChallenge, streak, personalizationProfile)
      .then((msg) => setAiCoachingMessage(msg, today))
      .catch(() => {});
  }, [
    todayChallenge?.id,
    streak?.current,
    personalizationProfile,
    aiCoachingDate,
    setAiCoachingMessage,
  ]);
  const topInsight = useMemo(
    () =>
      allCompletions.length >= 5
        ? generateInsights(allCompletions, streak, personalizationProfile)[0]
        : null,
    [allCompletions, streak, personalizationProfile],
  );

  const chapter = activeChapter ? CHAPTER_MAP[activeChapter.chapterId] : null;
  const chapterProgress = useMemo(
    () =>
      activeChapter && chapter
        ? getChapterProgress(activeChapter, chapter, todayStr(), allCompletions)
        : null,
    [activeChapter, chapter, allCompletions],
  );

  // Mark a chapter complete once its goal is reached, award XP + badge
  useEffect(() => {
    if (activeChapter && chapterProgress?.isComplete) {
      const chapter = CHAPTER_MAP[activeChapter.chapterId];
      completeChapter(activeChapter.chapterId);
      if (chapter) addPoints(chapter.xpReward);
    }
  }, [activeChapter?.chapterId, chapterProgress?.isComplete]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={isLoading} onRefresh={loadData} tintColor={Colors.primary} />
      }
    >
      {/* ── Greeting ──────────────────────────────────────────────── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getGreeting()}</Text>
          <Text style={styles.name} accessibilityRole="header">
            {profile?.displayName || user?.displayName || 'friend'} 👋
          </Text>
        </View>
        {currentStreak > 0 && <StreakBadge streak={currentStreak} size="md" />}
      </View>

      {/* ── Grace-day save-the-streak banner ────────────────────────── */}
      {showGraceBanner && (
        <View
          style={styles.graceBanner}
          accessibilityRole="alert"
          accessibilityLabel={`Grace day active — your ${currentStreak}-day streak resets tomorrow unless you complete today's challenge.`}
        >
          <Text
            style={styles.graceEmoji}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            🕊️
          </Text>
          <View style={styles.graceTextGroup}>
            <Text style={styles.graceTitle}>Grace day — one left</Text>
            <Text style={styles.graceText}>
              {`Complete today's challenge to keep your ${currentStreak}-day streak alive.`}
            </Text>
          </View>
        </View>
      )}

      {/* ── Section label ─────────────────────────────────────────── */}
      <Text style={styles.sectionLabel} accessibilityRole="header">{`Today's challenge`}</Text>

      {/* ── Challenge hero ────────────────────────────────────────── */}
      {isLoading && !todayChallenge ? (
        <ChallengeSkeleton />
      ) : todayChallenge ? (
        <Animated.View
          style={[styles.heroCard, { opacity: fadeAnim, borderLeftColor: categoryColor }]}
        >
          {/* Top row */}
          <View style={styles.heroTop}>
            <CategoryPill category={todayChallenge.category} />
            {isCompleted && (
              <View style={styles.doneBadge}>
                <Text style={styles.doneText}>✓ Done</Text>
              </View>
            )}
          </View>

          {/* Emoji + title */}
          <Text style={styles.heroEmoji}>{todayChallenge.emoji}</Text>
          <Text style={styles.heroTitle}>{todayChallenge.title}</Text>
          <Text style={styles.heroDesc}>{todayChallenge.description}</Text>

          {/* Meta pills */}
          <View style={styles.metaRow}>
            {todayChallenge.duration && (
              <View style={[styles.pill, { backgroundColor: categoryLight }]}>
                <Text style={[styles.pillText, { color: categoryColor }]}>
                  ⏱ {todayChallenge.duration}
                </Text>
              </View>
            )}
            <View style={[styles.pill, { backgroundColor: Colors.streakLight }]}>
              <Text style={[styles.pillText, { color: Colors.streak }]}>
                ⭐ {todayChallenge.points} pts
              </Text>
            </View>
            <View style={[styles.pill, { backgroundColor: Colors.cardAlt }]}>
              <Text style={[styles.pillText, { color: Colors.textSecondary }]}>
                {todayChallenge.difficulty === 'hard'
                  ? '🔥 Hard'
                  : todayChallenge.difficulty === 'medium'
                    ? '⚡ Medium'
                    : '✦ Easy'}
              </Text>
            </View>
          </View>

          {/* Primary CTA */}
          {!isCompleted ? (
            <Button
              title="Start challenge →"
              onPress={() => navigation.navigate('DailyChallenge')}
              style={[styles.cta, { backgroundColor: categoryColor }]}
            />
          ) : (
            <View style={styles.completedCta}>
              <Text style={styles.completedCtaEmoji}>🌿</Text>
              <Text style={styles.completedCtaText}>Done for today — see you tomorrow!</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('DailyChallenge')}
                activeOpacity={0.7}
                accessibilityRole="link"
                accessibilityLabel="View challenge"
              >
                <Text style={[styles.viewLink, { color: categoryColor }]}>View challenge →</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      ) : null}

      {/* ── Smart insight ─────────────────────────────────────────── */}
      {topInsight && (
        <View style={styles.insightChip}>
          <Text style={styles.insightIcon}>{topInsight.icon}</Text>
          <View style={styles.insightCopy}>
            <Text style={styles.insightText}>{topInsight.text}</Text>
            <Text style={styles.insightEvidence}>{topInsight.evidence}</Text>
          </View>
        </View>
      )}

      {/* ── AI coaching message ───────────────────────────────────── */}
      {aiCoachingMessage && !isCompleted && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Coach')}
          style={styles.coachCard}
          accessibilityRole="button"
          accessibilityLabel={`✦ CoachChat →${aiCoachingMessage}`}
          accessibilityHint="Opens the coach chat."
        >
          <View style={styles.coachHeader}>
            <Text style={styles.coachLabel}>✦ Coach</Text>
            <Text style={styles.coachChat}>Chat →</Text>
          </View>
          <Text style={styles.coachText}>{aiCoachingMessage}</Text>
        </TouchableOpacity>
      )}

      {/* ── Life Chapter ──────────────────────────────────────────── */}
      {chapter && chapterProgress ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Chapters')}
          style={[styles.chapterCard, { borderLeftColor: chapter.accent }]}
          accessibilityRole="button"
          accessibilityLabel={`${chapter.title} — day ${chapterProgress.dayIndex} of ${chapterProgress.totalDays}, ${chapterProgress.completedCount} done. Tap to view chapters.`}
          accessibilityValue={{
            min: 0,
            max: chapterProgress.totalDays,
            now: chapterProgress.completedCount,
          }}
        >
          <View style={styles.chapterTop}>
            <Text style={styles.chapterEmoji}>{chapter.emoji}</Text>
            <View style={styles.chapterHeaderText}>
              <Text style={styles.chapterTitle}>{chapter.title}</Text>
              <Text style={styles.chapterMeta}>
                Day {chapterProgress.dayIndex} of {chapterProgress.totalDays} ·{' '}
                {chapterProgress.completedCount} done
              </Text>
            </View>
            <Text style={[styles.chapterChevron, { color: chapter.accent }]}>›</Text>
          </View>
          <View style={styles.chapterTrack}>
            <View
              style={[
                styles.chapterFill,
                {
                  backgroundColor: chapter.accent,
                  width: `${Math.round(chapterProgress.fraction * 100)}%`,
                },
              ]}
            />
          </View>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Chapters')}
          style={styles.chapterCta}
          accessibilityRole="button"
          accessibilityLabel="Start a Life Chapter — a themed multi-day journey"
        >
          <Text style={styles.chapterCtaEmoji}>🧭</Text>
          <View style={styles.chapterCtaText}>
            <Text style={styles.chapterCtaTitle}>Start a Life Chapter</Text>
            <Text style={styles.chapterCtaSub}>A themed multi-day journey</Text>
          </View>
          <Text style={styles.chapterChevron}>›</Text>
        </TouchableOpacity>
      )}

      {/* ── Quick stats — hidden until the user has at least one win,
              so a fresh account isn't confronted with a wall of zeros. ── */}
      {(profile?.totalCompleted ?? 0) > 0 ? (
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{profile?.totalCompleted ?? 0}</Text>
            <Text style={styles.statLabel}>wins</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: Colors.streak }]}>{currentStreak}</Text>
            <Text style={styles.statLabel}>streak 🔥</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: Colors.xp }]}>
              {profile?.totalPoints ?? 0}
            </Text>
            <Text style={styles.statLabel}>points ⭐</Text>
          </View>
        </View>
      ) : (
        <View style={styles.firstRunCard}>
          <Text
            style={styles.firstRunEmoji}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            🌱
          </Text>
          <Text style={styles.firstRunTitle}>Your first win awaits</Text>
          <Text style={styles.firstRunText}>
            {`Complete today's challenge to start your streak. Wins, points, and insights show up here as you go.`}
          </Text>
        </View>
      )}

      {/* ── Footer nudge ──────────────────────────────────────────── */}
      <Text style={styles.footer}>
        {isCompleted ? COPY.home.completedFooter : COPY.home.defaultFooter}
      </Text>
    </ScrollView>
  );
};

/* eslint-disable react-native/sort-styles -- historical grouping preserved for readability */
const styles = StyleSheet.create({
  container: { backgroundColor: Colors.background, flex: 1 },
  content: { gap: 14, padding: 20, paddingBottom: 48 },

  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 4,
    paddingTop: 8,
  },
  greeting: { color: Colors.textSecondary, fontSize: 14, fontWeight: '500' },
  name: { color: Colors.text, fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },

  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },

  graceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.streakLight,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.streak,
  },
  graceEmoji: { fontSize: 26 },
  graceTextGroup: { flex: 1 },
  graceTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.streak,
    letterSpacing: -0.1,
  },
  graceText: {
    fontSize: 13,
    color: Colors.text,
    marginTop: 2,
    lineHeight: 18,
  },

  // Challenge hero card
  heroCard: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderLeftWidth: 5,
    borderRadius: 20,
    borderWidth: 1.5,
    elevation: 4,
    gap: 12,
    padding: 20,
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
  },
  heroTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  doneBadge: {
    backgroundColor: Colors.successLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  doneText: { color: Colors.success, fontSize: 13, fontWeight: '700' },

  heroEmoji: { fontSize: 52, lineHeight: 60 },
  heroTitle: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: 32,
  },
  heroDesc: { color: Colors.textSecondary, fontSize: 15, lineHeight: 22 },

  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  pillText: { fontSize: 13, fontWeight: '600' },

  cta: { marginTop: 4 },

  completedCta: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  completedCtaEmoji: { fontSize: 28 },
  completedCtaText: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  viewLink: { fontSize: 14, fontWeight: '600', paddingVertical: 4 },

  // Insight chip
  insightChip: {
    alignItems: 'flex-start',
    backgroundColor: Colors.cardAlt,
    borderColor: Colors.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  insightCopy: { flex: 1, gap: 3 },
  insightEvidence: { color: Colors.textSecondary, fontSize: 11, lineHeight: 16 },
  insightIcon: { fontSize: 16, lineHeight: 22 },
  insightText: {
    color: Colors.textSecondary,
    flex: 1,
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 20,
  },

  // AI coach card
  coachCard: {
    backgroundColor: Colors.insightSurface,
    borderColor: Colors.insightBorder,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  coachHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  coachLabel: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  coachChat: { color: Colors.primary, fontSize: 12, fontWeight: '700' },
  coachText: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 21,
  },

  // Life Chapter card
  chapterCard: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    padding: 16,
  },
  chapterTop: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  chapterEmoji: { fontSize: 28 },
  chapterHeaderText: { flex: 1, gap: 2 },
  chapterTitle: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  chapterMeta: { color: Colors.textSecondary, fontSize: 12, fontWeight: '500' },
  chapterChevron: { color: Colors.textLight, fontSize: 24, fontWeight: '300' },
  chapterTrack: {
    backgroundColor: Colors.border,
    borderRadius: 4,
    height: 8,
    overflow: 'hidden',
  },
  chapterFill: { borderRadius: 4, height: '100%' },

  chapterCta: {
    alignItems: 'center',
    backgroundColor: Colors.cardAlt,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 16,
  },
  chapterCtaEmoji: { fontSize: 26 },
  chapterCtaText: { flex: 1, gap: 2 },
  chapterCtaTitle: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  chapterCtaSub: { color: Colors.textSecondary, fontSize: 12 },

  // Stats
  statsRow: {
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    padding: 18,
  },
  statBox: { alignItems: 'center', flex: 1, gap: 3 },
  statDivider: { backgroundColor: Colors.border, height: 32, width: 1 },
  statValue: { color: Colors.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  statLabel: { color: Colors.textSecondary, fontSize: 11, fontWeight: '500' },

  firstRunCard: {
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
    padding: 20,
  },
  firstRunEmoji: { fontSize: 32, marginBottom: 4 },
  firstRunTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  firstRunText: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: 8,
    textAlign: 'center',
  },

  footer: {
    color: Colors.textLight,
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 22,
    paddingHorizontal: 8,
    paddingTop: 4,
    textAlign: 'center',
  },
});
