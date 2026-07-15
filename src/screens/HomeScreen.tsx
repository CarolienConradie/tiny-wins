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
import { useNavigation } from '@react-navigation/native';
import { Colors, CategoryColors, CategoryLightColors } from '../constants/colors';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { useChapterStore } from '../store/chapterStore';
import { getOrAssignDailyChallenge } from '../services/challengeEngine';
import { getTodayCompletion, getWeekCompletions, getAllCompletions } from '../services/challengeService';
import { getPreferences } from '../services/preferencesService';
import { getStreakRecord } from '../services/streakService';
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
  const navigation  = useNavigation<any>();
  const { user, profile, addPoints } = useAuthStore();
  const {
    todayChallenge, todayCompletion, weekCompletions, allCompletions,
    streak, isLoading,
    setTodayChallenge, setTodayCompletion, setWeekCompletions,
    setAllCompletions, setStreak, setLoading,
    aiCoachingMessage, aiCoachingDate, setAiCoachingMessage,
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
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
      return;
    }
    setLoading(true);
    try {
      const date = todayStr();

      // Load everything in parallel. Each fetch is wrapped so a failure yields
      // `{ ok: false }` rather than `null`/`[]` — otherwise a network blip on
      // launch would blank out the last-known state the user can still see.
      const settle = <T,>(p: Promise<T>) =>
        p.then(value => ({ ok: true as const, value }))
         .catch(() => ({ ok: false as const }));

      const [prefs, streakRecord, completion, week, all] = await Promise.all([
        settle(getPreferences(user.uid)),
        settle(getStreakRecord(user.uid)),
        settle(getTodayCompletion(user.uid)),
        settle(getWeekCompletions(user.uid)),
        settle(getAllCompletions(user.uid)),
      ]);

      if (streakRecord.ok) setStreak(streakRecord.value);
      if (completion.ok)   setTodayCompletion(completion.value);
      if (week.ok)         setWeekCompletions(week.value);
      if (all.ok)          setAllCompletions(all.value);

      const history = all.ok ? all.value : allCompletions;
      const personalization = history.length > 0
        ? buildPersonalizationProfile(history)
        : null;

      // Active Life Chapter biases the daily challenge toward its theme
      const chapterFocus = activeChapter
        ? CHAPTER_MAP[activeChapter.chapterId]?.focusCategories ?? []
        : [];

      // Assign today's challenge — local fallback if Firestore is unreachable
      let challenge;
      try {
        challenge = await getOrAssignDailyChallenge(user.uid, date, prefs.ok ? prefs.value : null, personalization, chapterFocus);
      } catch {
        const seed = user.uid.charCodeAt(0) + new Date().getDate();
        challenge = CHALLENGES[seed % CHALLENGES.length];
      }
      setTodayChallenge(challenge);
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
    } catch (e) {
      console.warn('HomeScreen load error:', e);
    } finally {
      setLoading(false);
    }
  }, [user, activeChapter?.chapterId]);

  useEffect(() => { loadData(); }, [loadData]);

  const isCompleted   = !!todayCompletion;
  const currentStreak = streak?.current ?? 0;
  const categoryColor = todayChallenge ? CategoryColors[todayChallenge.category]      : Colors.primary;
  const categoryLight = todayChallenge ? CategoryLightColors[todayChallenge.category] : Colors.cardAlt;

  const personalizationProfile = useMemo(
    () => allCompletions.length > 0 ? buildPersonalizationProfile(allCompletions) : null,
    [allCompletions]
  );

  // Fetch AI coaching message once per day, after challenge is assigned.
  // Declared after personalizationProfile so its useMemo is available; the
  // effect fires when the challenge, streak, or personalization changes.
  useEffect(() => {
    const today = todayStr();
    if (!todayChallenge || aiCoachingDate === today) return;
    getDailyCoachingMessage(todayChallenge, streak, personalizationProfile)
      .then(msg => setAiCoachingMessage(msg, today))
      .catch(() => {});
  }, [todayChallenge?.id, streak?.current, personalizationProfile, aiCoachingDate, setAiCoachingMessage]);
  const topInsight = useMemo(
    () => allCompletions.length >= 5
      ? generateInsights(allCompletions, streak, personalizationProfile)[0]
      : null,
    [allCompletions, streak, personalizationProfile]
  );

  const chapter = activeChapter ? CHAPTER_MAP[activeChapter.chapterId] : null;
  const chapterProgress = useMemo(
    () => (activeChapter && chapter)
      ? getChapterProgress(activeChapter, chapter, todayStr(), allCompletions)
      : null,
    [activeChapter, chapter, allCompletions]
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
          <Text style={styles.name}>
            {profile?.displayName || user?.displayName || 'friend'} 👋
          </Text>
        </View>
        {currentStreak > 0 && <StreakBadge streak={currentStreak} size="md" />}
      </View>

      {/* ── Section label ─────────────────────────────────────────── */}
      <Text style={styles.sectionLabel}>Today's challenge</Text>

      {/* ── Challenge hero ────────────────────────────────────────── */}
      {isLoading && !todayChallenge ? (
        <ChallengeSkeleton />
      ) : todayChallenge ? (
        <Animated.View style={[styles.heroCard, { opacity: fadeAnim, borderLeftColor: categoryColor }]}>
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
                {todayChallenge.difficulty === 'hard' ? '🔥 Hard' : todayChallenge.difficulty === 'medium' ? '⚡ Medium' : '✦ Easy'}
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
              <Text style={styles.completedCtaText}>
                Done for today — see you tomorrow!
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('DailyChallenge')}
                activeOpacity={0.7}
              >
                <Text style={[styles.viewLink, { color: categoryColor }]}>
                  View challenge →
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      ) : null}

      {/* ── Smart insight ─────────────────────────────────────────── */}
      {topInsight && (
        <View style={styles.insightChip}>
          <Text style={styles.insightIcon}>{topInsight.icon}</Text>
          <Text style={styles.insightText}>{topInsight.text}</Text>
        </View>
      )}

      {/* ── AI coaching message ───────────────────────────────────── */}
      {aiCoachingMessage && !isCompleted && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Coach')}
          style={styles.coachCard}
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
        >
          <Text style={styles.chapterCtaEmoji}>🧭</Text>
          <View style={styles.chapterCtaText}>
            <Text style={styles.chapterCtaTitle}>Start a Life Chapter</Text>
            <Text style={styles.chapterCtaSub}>A themed multi-day journey</Text>
          </View>
          <Text style={styles.chapterChevron}>›</Text>
        </TouchableOpacity>
      )}

      {/* ── Quick stats ───────────────────────────────────────────── */}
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
          <Text style={[styles.statValue, { color: '#B07D00' }]}>{profile?.totalPoints ?? 0}</Text>
          <Text style={styles.statLabel}>points ⭐</Text>
        </View>
      </View>

      {/* ── Footer nudge ──────────────────────────────────────────── */}
      <Text style={styles.footer}>
        {isCompleted ? COPY.home.completedFooter : COPY.home.defaultFooter}
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content:   { padding: 20, paddingBottom: 48, gap: 14 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 8,
    paddingBottom: 4,
  },
  greeting: { fontSize: 14, color: Colors.textSecondary, fontWeight: '500' },
  name:     { fontSize: 24, fontWeight: '700', color: Colors.text, letterSpacing: -0.3 },

  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  // Challenge hero card
  heroCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
    gap: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderLeftWidth: 5,
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 4,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  doneBadge: {
    backgroundColor: Colors.successLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  doneText: { color: Colors.success, fontSize: 13, fontWeight: '700' },

  heroEmoji: { fontSize: 52, lineHeight: 60 },
  heroTitle: { fontSize: 24, fontWeight: '700', color: Colors.text, letterSpacing: -0.3, lineHeight: 32 },
  heroDesc:  { fontSize: 15, color: Colors.textSecondary, lineHeight: 22 },

  metaRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  pill:    { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  pillText:{ fontSize: 13, fontWeight: '600' },

  cta: { marginTop: 4 },

  completedCta: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  completedCtaEmoji: { fontSize: 28 },
  completedCtaText:  { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  viewLink:          { fontSize: 14, fontWeight: '600', paddingVertical: 4 },

  // Insight chip
  insightChip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.cardAlt,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  insightIcon: { fontSize: 16, lineHeight: 22 },
  insightText: { flex: 1, fontSize: 13, color: Colors.textSecondary, lineHeight: 20, fontStyle: 'italic' },

  // AI coach card
  coachCard: {
    backgroundColor: '#F0F4FF',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: '#C7D7FF',
  },
  coachHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  coachLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  coachChat: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  coachText: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 21,
  },

  // Life Chapter card
  chapterCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
  },
  chapterTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chapterEmoji: { fontSize: 28 },
  chapterHeaderText: { flex: 1, gap: 2 },
  chapterTitle: { fontSize: 15, fontWeight: '700', color: Colors.text },
  chapterMeta: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  chapterChevron: { fontSize: 24, color: Colors.textLight, fontWeight: '300' },
  chapterTrack: {
    height: 8,
    backgroundColor: Colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  chapterFill: { height: '100%', borderRadius: 4 },

  chapterCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.cardAlt,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chapterCtaEmoji: { fontSize: 26 },
  chapterCtaText: { flex: 1, gap: 2 },
  chapterCtaTitle: { fontSize: 15, fontWeight: '700', color: Colors.text },
  chapterCtaSub: { fontSize: 12, color: Colors.textSecondary },

  // Stats
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  statBox:     { flex: 1, alignItems: 'center', gap: 3 },
  statDivider: { width: 1, height: 32, backgroundColor: Colors.border },
  statValue:   { fontSize: 26, fontWeight: '800', color: Colors.text, letterSpacing: -0.5 },
  statLabel:   { fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },

  footer: {
    textAlign: 'center',
    fontSize: 14,
    color: Colors.textLight,
    fontStyle: 'italic',
    lineHeight: 22,
    paddingHorizontal: 8,
    paddingTop: 4,
  },
});
