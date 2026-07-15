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
import { useNavigation } from '@react-navigation/native';
import { lightImpact, mediumImpact, successNotify, selectionClick } from '../utils/haptics';
import { Colors, CategoryColors, CategoryLightColors } from '../constants/colors';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { completeChallenge } from '../services/challengeService';
import { swapDailyChallenge } from '../services/challengeEngine';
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

export const DailyChallengeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, addPoints, incrementCompleted } = useAuthStore();
  const {
    todayChallenge, todayCompletion, markCompleted, streak,
    allCompletions, swapUsedDate, setTodayChallenge, markSwapUsed,
    setLastPointsAward,
  } = useChallengeStore();
  const { activeChapter } = useChapterStore();

  const [note,       setNote]       = useState('');
  const [loading,    setLoading]    = useState(false);
  const [swapping,   setSwapping]   = useState(false);

  const date       = todayStr();
  const swapUsed   = swapUsedDate === date;

  const personalization = allCompletions.length > 0
    ? buildPersonalizationProfile(allCompletions) : null;
  const xpMultiplier = getXpMultiplier(personalization);

  const cardOpacity  = useRef(new Animated.Value(0)).current;
  const cardTranslY  = useRef(new Animated.Value(18)).current;
  const tipOpacity   = useRef(new Animated.Value(0)).current;
  const actionOpacity = useRef(new Animated.Value(0)).current;

  const challenge   = todayChallenge;
  const isCompleted = !!todayCompletion;

  const categoryColor = challenge ? CategoryColors[challenge.category]      : Colors.primary;
  const categoryLight = challenge ? CategoryLightColors[challenge.category] : Colors.cardAlt;

  useEffect(() => {
    Animated.stagger(80, [
      Animated.parallel([
        Animated.timing(cardOpacity,  { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.spring(cardTranslY,  { toValue: 0, friction: 9, tension: 100, useNativeDriver: true }),
      ]),
      Animated.timing(tipOpacity,    { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.timing(actionOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleComplete = async () => {
    if (!user || !challenge || isCompleted) return;
    setLoading(true);
    successNotify();

    // ── Compute award optimistically from local state ─────────────────────
    // This lets us navigate immediately without waiting for Firestore.
    const base        = challenge.points * xpMultiplier;
    const newStreak   = (streak?.current ?? 0) + 1;
    const bonus       = STREAK_MILESTONES[newStreak]?.bonus ?? 0;
    const total       = base + bonus;
    const completedAt = new Date().toISOString();
    const date        = todayStr();

    const optimisticAward: PointsAward = {
      base,
      bonus,
      total,
      streakMilestone:          STREAK_MILESTONES[newStreak] ? newStreak : undefined,
      isStreakRestored:          false,
      newStreak,
      newlyUnlockedAchievements: [],
    };

    const completion = {
      challengeId:  challenge.id,
      completedAt,
      date,
      note:         note.trim() || undefined,
      pointsEarned: base,
      bonusPoints:  bonus,
    };

    // ── Update local store + navigate — instant, no Firestore wait ────────
    addPoints(total);
    incrementCompleted();
    markCompleted(completion, optimisticAward);
    setLoading(false);
    navigation.navigate('CompletedChallenge');

    // ── Persist to Firestore in background ────────────────────────────────
    completeChallenge(user.uid, challenge.id, note.trim() || undefined)
      .then(actualAward => {
        if (actualAward.newlyUnlockedAchievements.length > 0) {
          const merged = { ...optimisticAward, ...actualAward };
          setLastPointsAward(merged);
        }
      })
      .catch(err => console.warn('completeChallenge sync error:', err));
  };

  const handleSwap = async () => {
    if (!user || !challenge || swapUsed || isCompleted) return;
    setSwapping(true);
    mediumImpact();
    try {
      const prefs = await getPreferences(user.uid).catch(() => null);
      const chapterFocus = activeChapter
        ? CHAPTER_MAP[activeChapter.chapterId]?.focusCategories ?? []
        : [];
      const next = await swapDailyChallenge(user.uid, date, prefs, personalization, challenge.id, chapterFocus);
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
        <Card elevated style={[styles.heroCard, { borderTopWidth: 4, borderTopColor: categoryColor }]}>
          <View style={styles.heroTop}>
            <CategoryPill category={challenge.category} selected />
            {isCompleted ? (
              <View style={[styles.doneBadge, { backgroundColor: categoryLight }]}>
                <Text style={[styles.doneText, { color: categoryColor }]}>✓ Completed</Text>
              </View>
            ) : (
              <TouchableOpacity
                onPress={handleSwap}
                disabled={swapUsed || swapping}
                style={[styles.swapBtn, (swapUsed || swapping) && styles.swapBtnUsed]}
                activeOpacity={0.7}
              >
                <Text style={[styles.swapText, swapUsed && styles.swapTextUsed]}>
                  {swapping ? '…' : swapUsed ? 'Swapped' : '🔀 Swap'}
                </Text>
              </TouchableOpacity>
            )}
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
                {challenge.difficulty === 'hard' ? '🔥 Hard' : challenge.difficulty === 'medium' ? '⚡ Medium' : '✦ Easy'}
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
                todayCompletion.pointsEarned + todayCompletion.bonusPoints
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
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 48, gap: 16 },

  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  emptyText: { color: Colors.textSecondary, fontSize: 16 },

  heroCard: { gap: 14 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  doneBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  doneText: { fontSize: 13, fontWeight: '700' },
  swapBtn: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: Colors.cardAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  swapBtnUsed: { opacity: 0.5 },
  swapText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  swapTextUsed: { color: Colors.textLight },
  heroEmoji: { fontSize: 56 },
  heroTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
    lineHeight: 34,
  },
  heroDesc: { fontSize: 16, color: Colors.textSecondary, lineHeight: 24 },

  metaRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  metaPill: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  metaPillText: { fontSize: 13, fontWeight: '600' },

  tipCard: { gap: 8, backgroundColor: Colors.cardAlt },
  tipLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  tipText: { fontSize: 15, color: Colors.text, lineHeight: 22, fontStyle: 'italic' },

  noteCard: { gap: 8 },
  noteLabel: { fontSize: 14, fontWeight: '700', color: Colors.text },
  noteHint: { fontSize: 13, color: Colors.textSecondary },
  noteInput: {
    backgroundColor: Colors.cardAlt,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: Colors.text,
    minHeight: 90,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 4,
  },
  completedNote: { fontSize: 15, color: Colors.text, lineHeight: 22, fontStyle: 'italic' },

  pointsPreview: {
    backgroundColor: Colors.cardAlt,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  pointsPreviewText: { fontSize: 14, color: Colors.textSecondary },

  earnedRow: {
    backgroundColor: Colors.streakLight,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  earnedText: { fontSize: 15, color: Colors.streak, fontWeight: '600' },

  viewBtn: { alignItems: 'center', paddingVertical: 16 },
  viewBtnText: { fontSize: 15, fontWeight: '600' },

  footerNudge: {
    textAlign: 'center',
    fontSize: 14,
    color: Colors.textLight,
    fontStyle: 'italic',
    paddingHorizontal: 16,
    lineHeight: 22,
  },
});
