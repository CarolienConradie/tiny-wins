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

// ── Main screen ───────────────────────────────────────────────────────────

export const CompletedChallengeScreen: React.FC = () => {
  const navigation  = useNavigation<any>();
  const { user, profile } = useAuthStore();
  const { lastPointsAward, streak, allCompletions, todayChallenge, todayCompletion } = useChallengeStore();
  const { activeChapter } = useChapterStore();

  const tomorrowChallenge = useTomorrowPreview(user?.uid, allCompletions, activeChapter);
  const reflection = useReflectionFlow(todayChallenge, todayCompletion?.note);

  const checkScale       = useRef(new Animated.Value(0)).current;
  const contentOpacity   = useRef(new Animated.Value(0)).current;
  const pointsScale      = useRef(new Animated.Value(0.5)).current;
  const milestoneOpacity = useRef(new Animated.Value(0)).current;
  const achieveOpacity   = useRef(new Animated.Value(0)).current;
  const statsOpacity     = useRef(new Animated.Value(0)).current;

  const award          = lastPointsAward;
  const currentStreak  = streak?.current ?? (award?.newStreak ?? 0);
  const hasMilestone   = !!award?.streakMilestone;
  const milestoneInfo  = award?.streakMilestone ? STREAK_MILESTONES[award.streakMilestone] : null;
  const newAchievements = award?.newlyUnlockedAchievements ?? [];

  const message = useMemo(
    () => COPY.completion.messages[Math.floor(Math.random() * COPY.completion.messages.length)],
    []
  );

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(contentOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.spring(checkScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      ]),
      Animated.spring(pointsScale, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }),
      ...(hasMilestone
        ? [Animated.timing(milestoneOpacity, { toValue: 1, duration: 380, useNativeDriver: true })]
        : []),
      ...(newAchievements.length > 0
        ? [Animated.timing(achieveOpacity, { toValue: 1, duration: 380, useNativeDriver: true })]
        : []),
      Animated.timing(statsOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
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
            {newAchievements.map(id => {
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
              <Text style={styles.longestText}>Best: {streak!.longest} days</Text>
            )}
          </View>
        )}

        {/* Stats strip */}
        <Animated.View style={[styles.statsRow, { opacity: statsOpacity }]}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{profile?.totalCompleted ?? 1}</Text>
            <Text style={styles.statLabel}>wins</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{currentStreak}</Text>
            <Text style={styles.statLabel}>streak</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{profile?.totalPoints ?? (award?.total ?? 0)}</Text>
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
          >
            <Text style={styles.primaryBtnText}>{COPY.completion.backCta}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Main', { screen: 'Progress' })}
            style={styles.ghostBtn}
            activeOpacity={0.7}
          >
            <Text style={styles.ghostBtnText}>{COPY.completion.progressCta}</Text>
          </TouchableOpacity>
        </View>

      </Animated.View>
    </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    paddingTop: 48,
    paddingBottom: 40,
  },
  content: { alignItems: 'center', width: '100%', gap: 20 },

  // Check circle + sparkles
  checkWrap: { alignItems: 'center', justifyContent: 'center', height: 100 },
  checkCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.success,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  checkIcon: { color: Colors.white, fontSize: 40, fontWeight: '700' },

  title: {
    fontSize: 34,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  message: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 25,
    fontStyle: 'italic',
    paddingHorizontal: 8,
  },

  // Points card
  pointsCard: {
    backgroundColor: Colors.streakLight,
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 28,
    alignItems: 'center',
    width: '100%',
    gap: 6,
  },
  pointsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.streak,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  pointsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pointsStar: { fontSize: 28 },
  counterValue: { fontSize: 48, fontWeight: '800', color: Colors.streak, letterSpacing: -1 },
  breakdownRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  breakdownItem: { fontSize: 13, color: Colors.streak, opacity: 0.7 },
  breakdownSep: { fontSize: 13, color: Colors.streak, opacity: 0.4 },
  breakdownBonus: { fontSize: 13, color: Colors.streak, fontWeight: '600' },

  // Milestone banner
  milestoneBanner: {
    backgroundColor: Colors.successLight,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  milestoneEmoji: { fontSize: 28 },
  milestoneText: { flex: 1, gap: 2 },
  milestoneTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  milestoneBonus: { fontSize: 13, color: Colors.success, fontWeight: '600' },

  // Achievement unlocks
  achieveBlock: {
    width: '100%',
    gap: 10,
  },
  achieveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  achieveEmoji: { fontSize: 28 },
  achieveText: { flex: 1, gap: 2 },
  achieveLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  achieveName: { fontSize: 15, fontWeight: '700', color: Colors.text },
  achieveBonus: { fontSize: 13, fontWeight: '700', color: Colors.streak },

  // Streak
  streakSection: { alignItems: 'center', gap: 8 },
  streakLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  longestText: { fontSize: 12, color: Colors.textLight, marginTop: 2 },

  // Stats strip
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 18,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stat: { flex: 1, alignItems: 'center', gap: 3 },
  statDivider: { width: 1, height: 28, backgroundColor: Colors.border, marginHorizontal: 8 },
  statValue: { fontSize: 24, fontWeight: '700', color: Colors.text },
  statLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Tomorrow preview
  tomorrowCard: {
    width: '100%',
    backgroundColor: Colors.cardAlt,
    borderRadius: 16,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tomorrowLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textLight,
    letterSpacing: 0.8,
  },
  tomorrowRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tomorrowEmoji: { fontSize: 28 },
  tomorrowText: { flex: 1, gap: 2 },
  tomorrowTitle: { fontSize: 15, fontWeight: '600', color: Colors.text, lineHeight: 20 },
  tomorrowMeta: { fontSize: 12, color: Colors.textSecondary },

  // Reflection
  reflectCard: {
    width: '100%',
    backgroundColor: '#F0F4FF',
    borderRadius: 16,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: '#C7D7FF',
  },
  reflectLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  reflectQuestion: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    lineHeight: 22,
  },
  reflectInput: {
    backgroundColor: Colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C7D7FF',
    padding: 12,
    fontSize: 14,
    color: Colors.text,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  reflectActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  reflectSubmit: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    minWidth: 80,
    alignItems: 'center',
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
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  reflectResponse: {
    backgroundColor: Colors.white,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#C7D7FF',
  },
  reflectResponseText: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 21,
    fontStyle: 'italic',
  },

  // Actions
  actions: { width: '100%', gap: 10 },
  primaryBtn: {
    backgroundColor: Colors.primary,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: Colors.white, fontSize: 16, fontWeight: '600' },
  ghostBtn: { alignItems: 'center', paddingVertical: 10 },
  ghostBtnText: { color: Colors.textSecondary, fontSize: 15, fontWeight: '600' },
});
