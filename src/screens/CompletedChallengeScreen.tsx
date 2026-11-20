import React, { useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { USE_NATIVE_DRIVER } from '../utils/platform';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/colors';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { STREAK_MILESTONES } from '../constants/challenges';
import { ACHIEVEMENT_MAP } from '../constants/achievements';
import { StreakBadge } from '../components/StreakBadge';
import { Confetti } from '../components/Confetti';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { SparkleBurst } from '../components/SparkleBurst';
import { COPY } from '../constants/microcopy';
import { useChapterStore } from '../store/chapterStore';
import { useReflectionFlow } from '../hooks/useReflectionFlow';
import { useTomorrowPreview } from '../hooks/useTomorrowPreview';
import { summarizeCompletions } from '../services/progressService';

// ── Main screen ───────────────────────────────────────────────────────────

export const CompletedChallengeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuthStore();
  const { lastPointsAward, streak, allCompletions, todayChallenge, todayCompletion } =
    useChallengeStore();
  const { activeChapter } = useChapterStore();

  const totals = useMemo(() => summarizeCompletions(allCompletions), [allCompletions]);
  const tomorrowChallenge = useTomorrowPreview(user?.uid, allCompletions, activeChapter);
  const reflection = useReflectionFlow(todayChallenge, todayCompletion?.note);

  const checkScale = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const pointsScale = useRef(new Animated.Value(0.5)).current;
  const milestoneOpacity = useRef(new Animated.Value(0)).current;
  const achieveOpacity = useRef(new Animated.Value(0)).current;
  const statsOpacity = useRef(new Animated.Value(0)).current;

  const award = lastPointsAward;
  const currentStreak = streak?.current ?? award?.newStreak ?? 0;
  const hasMilestone = !!award?.streakMilestone;
  const milestoneInfo = award?.streakMilestone ? STREAK_MILESTONES[award.streakMilestone] : null;
  const newAchievements = award?.newlyUnlockedAchievements ?? [];

  const message = useMemo(
    () => COPY.completion.messages[Math.floor(Math.random() * COPY.completion.messages.length)],
    [],
  );

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(checkScale, {
          toValue: 1,
          friction: 4,
          tension: 120,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.spring(pointsScale, {
        toValue: 1,
        friction: 4,
        tension: 140,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      ...(hasMilestone
        ? [
            Animated.timing(milestoneOpacity, {
              toValue: 1,
              duration: 380,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]
        : []),
      ...(newAchievements.length > 0
        ? [
            Animated.timing(achieveOpacity, {
              toValue: 1,
              duration: 380,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]
        : []),
      Animated.timing(statsOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, []);

  return (
    <>
      <Confetti trigger={hasMilestone} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Animated.View style={[styles.content, { opacity: contentOpacity }]}>
          {/* Check circle + sparkles */}
          <View style={styles.checkWrap}>
            <Animated.View style={[styles.checkCircle, { transform: [{ scale: checkScale }] }]}>
              <Text style={styles.checkIcon}>✓</Text>
            </Animated.View>
            <SparkleBurst />
          </View>

          <Text style={styles.title}>{COPY.completion.headline}</Text>
          <Text style={styles.message}>{message}</Text>

          {/* Points card */}
          {award && (
            <Animated.View style={[styles.pointsCard, { transform: [{ scale: pointsScale }] }]}>
              <Text style={styles.pointsLabel}>{COPY.completion.pointsLabel}</Text>
              <View style={styles.pointsRow}>
                <Text style={styles.pointsStar}>⭐</Text>
                <AnimatedCounter target={award.total} style={styles.counterValue} />
              </View>
              {award.bonus > 0 && (
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownItem}>Base {award.base}</Text>
                  <Text style={styles.breakdownSep}>+</Text>
                  <Text style={styles.breakdownBonus}>Streak bonus {award.bonus}</Text>
                </View>
              )}
            </Animated.View>
          )}

          {/* Streak milestone */}
          {hasMilestone && milestoneInfo && (
            <Animated.View style={[styles.milestoneBanner, { opacity: milestoneOpacity }]}>
              <Text style={styles.milestoneEmoji}>🎉</Text>
              <View style={styles.milestoneText}>
                <Text style={styles.milestoneTitle}>{milestoneInfo.label}</Text>
                <Text style={styles.milestoneBonus}>+{milestoneInfo.bonus} bonus points</Text>
              </View>
            </Animated.View>
          )}

          {/* Newly unlocked achievements */}
          {newAchievements.length > 0 && (
            <Animated.View style={[styles.achieveBlock, { opacity: achieveOpacity }]}>
              {newAchievements.map((id) => {
                const def = ACHIEVEMENT_MAP[id];
                if (!def) return null;
                return (
                  <View key={id} style={styles.achieveRow}>
                    <Text style={styles.achieveEmoji}>{def.emoji}</Text>
                    <View style={styles.achieveText}>
                      <Text style={styles.achieveLabel}>{COPY.completion.achievementUnlocked}</Text>
                      <Text style={styles.achieveName}>{def.name}</Text>
                    </View>
                    <Text style={styles.achieveBonus}>+{def.xpBonus} XP</Text>
                  </View>
                );
              })}
            </Animated.View>
          )}

          {/* Streak badge */}
          {currentStreak > 0 && (
            <View style={styles.streakSection}>
              <Text style={styles.streakLabel}>{COPY.completion.streakLabel}</Text>
              <StreakBadge streak={currentStreak} size="lg" />
              {(streak?.longest ?? 0) > 1 && (
                <Text style={styles.longestText}>Best: {streak?.longest ?? 0} days</Text>
              )}
            </View>
          )}

          {/* Stats strip */}
          <Animated.View style={[styles.statsRow, { opacity: statsOpacity }]}>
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
          </Animated.View>

          {/* Tomorrow preview */}
          {tomorrowChallenge && (
            <View style={styles.tomorrowCard}>
              <Text style={styles.tomorrowLabel}>TOMORROW</Text>
              <View style={styles.tomorrowRow}>
                <Text style={styles.tomorrowEmoji}>{tomorrowChallenge.emoji}</Text>
                <View style={styles.tomorrowText}>
                  <Text style={styles.tomorrowTitle}>{tomorrowChallenge.title}</Text>
                  {tomorrowChallenge.duration && (
                    <Text style={styles.tomorrowMeta}>⏱ {tomorrowChallenge.duration}</Text>
                  )}
                </View>
              </View>
            </View>
          )}

          {/* Reflection card */}
          {reflection.question && (
            <View style={styles.reflectCard}>
              <Text style={styles.reflectLabel}>✦ Reflect</Text>
              <Text style={styles.reflectQuestion}>{reflection.question}</Text>
              {!reflection.submitted ? (
                <>
                  <TextInput
                    style={styles.reflectInput}
                    placeholder="Type your thoughts…"
                    placeholderTextColor={Colors.textLight}
                    multiline
                    value={reflection.answer}
                    onChangeText={reflection.setAnswer}
                    returnKeyType="done"
                    blurOnSubmit
                  />
                  <View style={styles.reflectActions}>
                    <TouchableOpacity
                      style={[
                        styles.reflectSubmit,
                        !reflection.answer.trim() && styles.reflectSubmitDisabled,
                      ]}
                      onPress={reflection.submit}
                      disabled={!reflection.answer.trim() || reflection.loading}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel="Submit reflection"
                      accessibilityState={{
                        disabled: !reflection.answer.trim() || reflection.loading,
                      }}
                    >
                      {reflection.loading ? (
                        <ActivityIndicator size="small" color={Colors.white} />
                      ) : (
                        <Text style={styles.reflectSubmitText}>Send →</Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={reflection.skip}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityLabel="Skip reflection"
                    >
                      <Text style={styles.reflectSkip}>Skip</Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : reflection.response ? (
                <View style={styles.reflectResponse}>
                  <Text style={styles.reflectResponseText}>{reflection.response}</Text>
                </View>
              ) : null}
            </View>
          )}

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.navigate('Main', { screen: 'Home' })}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Go home"
            >
              <Text style={styles.primaryBtnText}>{COPY.completion.backCta}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Main', { screen: 'Progress' })}
              style={styles.ghostBtn}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="View progress"
            >
              <Text style={styles.ghostBtnText}>{COPY.completion.progressCta}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    </>
  );
};

/* eslint-disable react-native/sort-styles -- historical grouping preserved for readability */
const styles = StyleSheet.create({
  container: { backgroundColor: Colors.background, flex: 1 },
  scroll: {
    alignItems: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    padding: 28,
    paddingBottom: 40,
    paddingTop: 48,
  },
  content: { alignItems: 'center', gap: 20, width: '100%' },

  // Check circle + sparkles
  checkWrap: { alignItems: 'center', height: 100, justifyContent: 'center' },
  checkCircle: {
    alignItems: 'center',
    backgroundColor: Colors.success,
    borderRadius: 44,
    elevation: 8,
    height: 88,
    justifyContent: 'center',
    shadowColor: Colors.success,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    width: 88,
  },
  checkIcon: { color: Colors.white, fontSize: 40, fontWeight: '700' },

  title: {
    color: Colors.text,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  message: {
    color: Colors.textSecondary,
    fontSize: 16,
    fontStyle: 'italic',
    lineHeight: 25,
    paddingHorizontal: 8,
    textAlign: 'center',
  },

  // Points card
  pointsCard: {
    alignItems: 'center',
    backgroundColor: Colors.streakLight,
    borderRadius: 20,
    gap: 6,
    paddingHorizontal: 28,
    paddingVertical: 20,
    width: '100%',
  },
  pointsLabel: {
    color: Colors.streak,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  pointsRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  pointsStar: { fontSize: 28 },
  counterValue: { color: Colors.streak, fontSize: 48, fontWeight: '800', letterSpacing: -1 },
  breakdownRow: { alignItems: 'center', flexDirection: 'row', gap: 6, marginTop: 2 },
  breakdownItem: { color: Colors.streak, fontSize: 13, opacity: 0.7 },
  breakdownSep: { color: Colors.streak, fontSize: 13, opacity: 0.4 },
  breakdownBonus: { color: Colors.streak, fontSize: 13, fontWeight: '600' },

  // Milestone banner
  milestoneBanner: {
    alignItems: 'center',
    backgroundColor: Colors.successLight,
    borderRadius: 16,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    width: '100%',
  },
  milestoneEmoji: { fontSize: 28 },
  milestoneText: { flex: 1, gap: 2 },
  milestoneTitle: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  milestoneBonus: { color: Colors.success, fontSize: 13, fontWeight: '600' },

  // Achievement unlocks
  achieveBlock: {
    gap: 10,
    width: '100%',
  },
  achieveRow: {
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  achieveEmoji: { fontSize: 28 },
  achieveText: { flex: 1, gap: 2 },
  achieveLabel: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  achieveName: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  achieveBonus: { color: Colors.streak, fontSize: 13, fontWeight: '700' },

  // Streak
  streakSection: { alignItems: 'center', gap: 8 },
  streakLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  longestText: { color: Colors.textSecondary, fontSize: 12, marginTop: 2 },

  // Stats strip
  statsRow: {
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    padding: 18,
    width: '100%',
  },
  stat: { alignItems: 'center', flex: 1, gap: 3 },
  statDivider: { backgroundColor: Colors.border, height: 28, marginHorizontal: 8, width: 1 },
  statValue: { color: Colors.text, fontSize: 24, fontWeight: '700' },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // Tomorrow preview
  tomorrowCard: {
    backgroundColor: Colors.cardAlt,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
    padding: 16,
    width: '100%',
  },
  tomorrowLabel: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  tomorrowRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  tomorrowEmoji: { fontSize: 28 },
  tomorrowText: { flex: 1, gap: 2 },
  tomorrowTitle: { color: Colors.text, fontSize: 15, fontWeight: '600', lineHeight: 20 },
  tomorrowMeta: { color: Colors.textSecondary, fontSize: 12 },

  // Reflection
  reflectCard: {
    backgroundColor: Colors.insightSurface,
    borderColor: Colors.insightBorder,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    padding: 16,
    width: '100%',
  },
  reflectLabel: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  reflectQuestion: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
  },
  reflectInput: {
    backgroundColor: Colors.white,
    borderColor: Colors.insightBorder,
    borderRadius: 10,
    borderWidth: 1,
    color: Colors.text,
    fontSize: 14,
    minHeight: 72,
    padding: 12,
    textAlignVertical: 'top',
  },
  reflectActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  reflectSubmit: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 10,
    minWidth: 80,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  reflectSubmitDisabled: {
    opacity: 0.45,
  },
  reflectSubmitText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  reflectSkip: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  reflectResponse: {
    backgroundColor: Colors.white,
    borderColor: Colors.insightBorder,
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
  },
  reflectResponseText: {
    color: Colors.text,
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 21,
  },

  // Actions
  actions: { gap: 10, width: '100%' },
  primaryBtn: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 16,
    height: 52,
    justifyContent: 'center',
  },
  primaryBtnText: { color: Colors.white, fontSize: 16, fontWeight: '600' },
  ghostBtn: { alignItems: 'center', paddingVertical: 10 },
  ghostBtnText: { color: Colors.textSecondary, fontSize: 15, fontWeight: '600' },
});
