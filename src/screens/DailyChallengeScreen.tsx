import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Animated,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { USE_NATIVE_DRIVER } from '../utils/platform';
import { useNavigation } from '@react-navigation/native';
import { lightImpact, mediumImpact, successNotify, selectionClick } from '../utils/haptics';
import { Colors, CategoryColors, CategoryLightColors } from '../constants/colors';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { completeChallenge } from '../services/challengeService';
import { swapDailyChallenge } from '../services/challengeEngine';
import { isDemoUid } from '../services/demoMode';
import { getEarnedIds } from '../services/achievementService';
import { summarizeCompletions } from '../services/progressService';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { CategoryPill } from '../components/CategoryPill';
import { todayStr } from '../utils/date';
import { COPY } from '../constants/microcopy';
import { STREAK_MILESTONES } from '../constants/challenges';
import { PointsAward } from '../types';
import { buildPersonalizationProfile, getXpMultiplier } from '../services/personalizationService';
import { getPreferences } from '../services/preferencesService';
import { useChapterStore } from '../store/chapterStore';
import { CHAPTER_MAP } from '../constants/chapters';
import { isPublicDemo } from '../services/publicDemo';

export const DailyChallengeScreen: React.FC = () => {
  const publicDemo = isPublicDemo();
  const navigation = useNavigation<any>();
  const { user } = useAuthStore();
  const {
    todayChallenge,
    todayCompletion,
    markCompleted,
    streak,
    allCompletions,
    swapUsedDate,
    setTodayChallenge,
    markSwapUsed,
    setLastPointsAward,
  } = useChallengeStore();
  const { activeChapter } = useChapterStore();

  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [swapping, setSwapping] = useState(false);

  const date = todayStr();
  const swapUsed = swapUsedDate === date;

  const personalization =
    allCompletions.length > 0 ? buildPersonalizationProfile(allCompletions) : null;
  const xpMultiplier = getXpMultiplier(personalization);

  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardTranslY = useRef(new Animated.Value(18)).current;
  const tipOpacity = useRef(new Animated.Value(0)).current;
  const actionOpacity = useRef(new Animated.Value(0)).current;

  const challenge = todayChallenge;
  const isCompleted = !!todayCompletion;

  const categoryColor = challenge ? CategoryColors[challenge.category] : Colors.primary;
  const categoryLight = challenge ? CategoryLightColors[challenge.category] : Colors.cardAlt;

  useEffect(() => {
    Animated.stagger(80, [
      Animated.parallel([
        Animated.timing(cardOpacity, {
          toValue: 1,
          duration: 450,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(cardTranslY, {
          toValue: 0,
          friction: 9,
          tension: 100,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.timing(tipOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(actionOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, []);

  const handleComplete = async () => {
    if (!user || !challenge || isCompleted) return;
    setLoading(true);
    successNotify();

    // ── Compute award optimistically from local state ─────────────────────
    // This lets us navigate immediately without waiting for Firestore.
    const base = challenge.points * xpMultiplier;
    const newStreak = (streak?.current ?? 0) + 1;
    const bonus = STREAK_MILESTONES[newStreak]?.bonus ?? 0;
    const total = base + bonus;
    const completedAt = new Date().toISOString();
    const date = todayStr();

    const completion = {
      challengeId: challenge.id,
      completedAt,
      date,
      note: note.trim() || undefined,
      pointsEarned: base,
      bonusPoints: bonus,
    };

    const nextCompletions = [completion, ...allCompletions.filter((c) => c.date !== date)];
    const nextStreak = {
      uid: user.uid,
      current: newStreak,
      longest: Math.max(streak?.longest ?? 0, newStreak),
      lastCompletedDate: date,
      totalDays: (streak?.totalDays ?? 0) + (streak?.lastCompletedDate === date ? 0 : 1),
      graceDayActive: false,
      updatedAt: completedAt,
    };
    const priorStreak = streak ?? {
      uid: user.uid,
      current: 0,
      longest: 0,
      lastCompletedDate: '',
      totalDays: 0,
      graceDayActive: false,
      updatedAt: completedAt,
    };
    const priorEarned = getEarnedIds({
      uid: user.uid,
      allCompletions,
      streak: priorStreak,
      totalPoints: summarizeCompletions(allCompletions).totalPoints,
    });
    const nextEarned = getEarnedIds({
      uid: user.uid,
      allCompletions: nextCompletions,
      streak: nextStreak,
      totalPoints: summarizeCompletions(nextCompletions).totalPoints,
    });
    const newlyUnlockedAchievements = isDemoUid(user.uid)
      ? [...nextEarned].filter((id) => !priorEarned.has(id))
      : [];

    const optimisticAward: PointsAward = {
      base,
      bonus,
      total,
      streakMilestone: STREAK_MILESTONES[newStreak] ? newStreak : undefined,
      isStreakRestored: false,
      newStreak,
      newlyUnlockedAchievements,
    };

    // ── Update local store + navigate — instant, no Firestore wait ────────
    markCompleted(completion, optimisticAward);
    setLoading(false);
    navigation.navigate('CompletedChallenge');

    // ── Persist to Firestore in background ────────────────────────────────
    completeChallenge(user.uid, challenge.id, note.trim() || undefined)
      .then((actualAward) => {
        if (actualAward.newlyUnlockedAchievements.length > 0) {
          const merged = { ...optimisticAward, ...actualAward };
          setLastPointsAward(merged);
        }
      })
      .catch((err) => console.warn('completeChallenge sync error:', err));
  };

  const handleSwap = async () => {
    if (!user || !challenge || swapUsed || isCompleted) return;
    setSwapping(true);
    mediumImpact();
    try {
      const prefs = await getPreferences(user.uid).catch(() => null);
      const chapterFocus = activeChapter
        ? (CHAPTER_MAP[activeChapter.chapterId]?.focusCategories ?? [])
        : [];
      const next = await swapDailyChallenge(
        user.uid,
        date,
        prefs,
        personalization,
        challenge.id,
        chapterFocus,
      );
      setTodayChallenge(next);
      markSwapUsed(date);
    } catch (e) {
      console.warn('swap error:', e);
    } finally {
      setSwapping(false);
    }
  };

  if (!challenge) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>{COPY.challenge.loadingEmpty}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── Hero card ────────────────────────────────────────────────── */}
      <Animated.View
        style={{
          opacity: cardOpacity,
          transform: [{ translateY: cardTranslY }],
        }}
      >
        <Card
          elevated
          style={[styles.heroCard, { borderTopWidth: 4, borderTopColor: categoryColor }]}
        >
          <View style={styles.heroTop}>
            <CategoryPill category={challenge.category} selected />
            {isCompleted ? (
              <View style={[styles.doneBadge, { backgroundColor: categoryLight }]}>
                <Text style={[styles.doneText, { color: categoryColor }]}>✓ Completed</Text>
              </View>
            ) : !publicDemo ? (
              <TouchableOpacity
                onPress={handleSwap}
                disabled={swapUsed || swapping}
                style={[styles.swapBtn, (swapUsed || swapping) && styles.swapBtnUsed]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Swap today's challenge"
                accessibilityState={{ disabled: swapUsed || swapping }}
              >
                <Text style={[styles.swapText, swapUsed && styles.swapTextUsed]}>
                  {swapping ? '…' : swapUsed ? 'Swapped' : '🔀 Swap'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={styles.heroEmoji}>{challenge.emoji}</Text>
          <Text style={styles.heroTitle}>{challenge.title}</Text>
          <Text style={styles.heroDesc}>{challenge.description}</Text>

          <View style={styles.metaRow}>
            {challenge.duration && (
              <View style={[styles.metaPill, { backgroundColor: categoryLight }]}>
                <Text style={[styles.metaPillText, { color: categoryColor }]}>
                  ⏱ {challenge.duration}
                </Text>
              </View>
            )}
            <View style={[styles.metaPill, { backgroundColor: Colors.streakLight }]}>
              <Text style={[styles.metaPillText, { color: Colors.streak }]}>
                ⭐ {challenge.points} pts
              </Text>
            </View>
            <View style={[styles.metaPill, { backgroundColor: Colors.cardAlt }]}>
              <Text style={[styles.metaPillText, { color: Colors.textSecondary }]}>
                {challenge.difficulty === 'hard'
                  ? '🔥 Hard'
                  : challenge.difficulty === 'medium'
                    ? '⚡ Medium'
                    : '✦ Easy'}
              </Text>
            </View>
          </View>
        </Card>
      </Animated.View>

      {/* ── Tip ──────────────────────────────────────────────────────── */}
      {challenge.tip && (
        <Animated.View style={{ opacity: tipOpacity }}>
          <Card style={styles.tipCard}>
            <Text style={styles.tipLabel}>{COPY.challenge.tipLabel}</Text>
            <Text style={styles.tipText}>{challenge.tip}</Text>
          </Card>
        </Animated.View>
      )}

      {/* ── Note input / completed note ───────────────────────────────── */}
      {!publicDemo && (
        <Animated.View style={{ opacity: actionOpacity, gap: 12 }}>
          {!isCompleted ? (
            <Card style={styles.noteCard}>
              <Text style={styles.noteLabel}>{COPY.challenge.noteLabel}</Text>
              <Text style={styles.noteHint}>{COPY.challenge.noteHint}</Text>
              <TextInput
                style={styles.noteInput}
                value={note}
                onChangeText={setNote}
                placeholder={COPY.challenge.notePlaceholder}
                placeholderTextColor={Colors.textLight}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </Card>
          ) : todayCompletion?.note ? (
            <Card style={styles.noteCard}>
              <Text style={styles.noteLabel}>{COPY.challenge.completedNoteLabel}</Text>
              <Text style={styles.completedNote}>{todayCompletion.note}</Text>
            </Card>
          ) : null}

          {/* Points preview / earned */}
          {!isCompleted ? (
            <View style={styles.pointsPreview}>
              <Text style={styles.pointsPreviewText}>
                {COPY.challenge.pointsPreview(challenge.points)}
              </Text>
            </View>
          ) : todayCompletion ? (
            <View style={styles.earnedRow}>
              <Text style={styles.earnedText}>
                {COPY.challenge.earnedLabel(
                  todayCompletion.pointsEarned + todayCompletion.bonusPoints,
                )}
                {todayCompletion.bonusPoints > 0
                  ? COPY.challenge.bonusLabel(todayCompletion.bonusPoints)
                  : ''}
              </Text>
            </View>
          ) : null}

          {/* CTA */}
          {!isCompleted ? (
            <Button
              title={COPY.challenge.beforeCta}
              onPress={handleComplete}
              loading={loading}
              style={{ backgroundColor: categoryColor }}
            />
          ) : (
            <TouchableOpacity
              onPress={() => navigation.navigate('CompletedChallenge')}
              style={styles.viewBtn}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="View completed challenge"
            >
              <Text style={[styles.viewBtnText, { color: categoryColor }]}>
                {COPY.challenge.afterCta}
              </Text>
            </TouchableOpacity>
          )}

          <Text style={styles.footerNudge}>
            {isCompleted ? COPY.challenge.afterFooter : COPY.challenge.beforeFooter}
          </Text>
        </Animated.View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  completedNote: { color: Colors.text, fontSize: 15, fontStyle: 'italic', lineHeight: 22 },
  container: { backgroundColor: Colors.background, flex: 1 },

  content: { gap: 16, padding: 20, paddingBottom: 48 },
  doneBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },

  doneText: { fontSize: 13, fontWeight: '700' },
  earnedRow: {
    alignItems: 'center',
    backgroundColor: Colors.streakLight,
    borderRadius: 12,
    padding: 14,
  },
  earnedText: { color: Colors.streak, fontSize: 15, fontWeight: '600' },
  empty: {
    alignItems: 'center',
    backgroundColor: Colors.background,
    flex: 1,
    justifyContent: 'center',
  },
  emptyText: { color: Colors.textSecondary, fontSize: 16 },
  footerNudge: {
    color: Colors.textLight,
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 22,
    paddingHorizontal: 16,
    textAlign: 'center',
  },
  heroCard: { gap: 14 },
  heroDesc: { color: Colors.textSecondary, fontSize: 16, lineHeight: 24 },
  heroEmoji: { fontSize: 56 },
  heroTitle: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: 34,
  },
  heroTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },

  metaPill: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  metaPillText: { fontSize: 13, fontWeight: '600' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

  noteCard: { gap: 8 },
  noteHint: { color: Colors.textSecondary, fontSize: 13 },
  noteInput: {
    backgroundColor: Colors.cardAlt,
    borderColor: Colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: Colors.text,
    fontSize: 15,
    marginTop: 4,
    minHeight: 90,
    padding: 14,
  },

  noteLabel: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  pointsPreview: {
    alignItems: 'center',
    backgroundColor: Colors.cardAlt,
    borderRadius: 12,
    padding: 14,
  },
  pointsPreviewText: { color: Colors.textSecondary, fontSize: 14 },
  swapBtn: {
    backgroundColor: Colors.cardAlt,
    borderColor: Colors.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  swapBtnUsed: { opacity: 0.5 },

  swapText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  swapTextUsed: { color: Colors.textLight },

  tipCard: { backgroundColor: Colors.cardAlt, gap: 8 },
  tipLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },

  tipText: { color: Colors.text, fontSize: 15, fontStyle: 'italic', lineHeight: 22 },
  viewBtn: { alignItems: 'center', paddingVertical: 16 },

  viewBtnText: { fontSize: 15, fontWeight: '600' },
});
