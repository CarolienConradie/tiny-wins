import React, { useEffect, useCallback, useState, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Animated } from 'react-native';
import { Colors, CategoryColors, CategoryLightColors } from '../constants/colors';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { getAllCompletions } from '../services/challengeService';
import { DEMO_UID, isDemoUid } from '../services/demoMode';
import { getAchievementRecord, getEarnedIds } from '../services/achievementService';
import { getGraceDayStatus } from '../services/streakService';
import { getXPProgress } from '../services/xpService';
import { generateInsights } from '../services/insightService';
import { buildPersonalizationProfile } from '../services/personalizationService';
import { summarizeCompletions } from '../services/progressService';
import { CHALLENGES } from '../constants/challenges';
import { ACHIEVEMENTS, ACHIEVEMENT_GROUP_LABELS } from '../constants/achievements';
import { Category, AchievementRecord, InsightMessage } from '../types';
import { Card } from '../components/Card';
import { useLanguage } from '../hooks/useLanguage';
import { getWeeklyNarrative } from '../services/aiService';
import { XPBar } from '../components/XPBar';
import { WeekBarChart } from '../components/WeekBarChart';
import { CompletionCalendar } from '../components/CompletionCalendar';
import { AchievementCard } from '../components/AchievementCard';
import { formatDate } from '../utils/date';

const ALL_CATEGORIES: Category[] = [
  'health',
  'social',
  'mindfulness',
  'productivity',
  'environment',
];

const CATEGORY_LABELS: Record<Category, string> = {
  health: 'Health',
  social: 'Social',
  mindfulness: 'Mindfulness',
  productivity: 'Productivity',
  environment: 'Environment',
};

const GRACE_STATUS_CONFIG = {
  safe: { color: Colors.success, bg: Colors.successLight, label: 'Streak safe', icon: '✅' },
  at_risk: { color: Colors.streak, bg: Colors.streakLight, label: 'Grace day active', icon: '⚠️' },
  lost: { color: Colors.textLight, bg: Colors.cardAlt, label: 'Streak lost', icon: '💔' },
};

const AnimatedCategoryBar: React.FC<{
  category: Category;
  count: number;
  total: number;
  delay: number;
}> = ({ category, count, total, delay }) => {
  const widthAnim = useRef(new Animated.Value(0)).current;
  const fraction = total > 0 ? count / total : 0;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: fraction,
      duration: 600,
      delay,
      useNativeDriver: false,
    }).start();
  }, [fraction]);

  const color = CategoryColors[category] ?? Colors.primary;

  return (
    <View style={catStyles.row}>
      <View style={catStyles.labelRow}>
        <View style={[catStyles.dot, { backgroundColor: color }]} />
        <Text style={catStyles.name}>{CATEGORY_LABELS[category]}</Text>
        <Text style={catStyles.count}>{count}×</Text>
      </View>
      <View style={catStyles.track}>
        <Animated.View
          style={[
            catStyles.fill,
            {
              backgroundColor: color,
              width: widthAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
    </View>
  );
};

const catStyles = StyleSheet.create({
  count: { color: Colors.textSecondary, fontSize: 13, fontWeight: '500' },
  dot: { borderRadius: 5, flexShrink: 0, height: 10, width: 10 },
  fill: { borderRadius: 4, height: '100%' },
  labelRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  name: { color: Colors.text, flex: 1, fontSize: 14, fontWeight: '600' },
  row: { gap: 6 },
  track: { backgroundColor: Colors.border, borderRadius: 4, height: 8, overflow: 'hidden' },
});

export const ProgressScreen: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuthStore();
  const {
    allCompletions,
    weekCompletions,
    streak,
    isLoading,
    setAllCompletions,
    setLoading,
    weeklyNarrative,
    weeklyNarrativeDate,
    setWeeklyNarrative,
  } = useChallengeStore();

  const [achievementRecord, setAchievementRecord] = useState<AchievementRecord | null>(null);

  const today = new Date().toISOString().split('T')[0];
  const graceDayStatus = getGraceDayStatus(streak, today);
  const graceConfig = GRACE_STATUS_CONFIG[graceDayStatus];
  const totals = useMemo(() => summarizeCompletions(allCompletions), [allCompletions]);
  const demoAchievementRecord = useMemo<AchievementRecord | null>(() => {
    if (!user || !isDemoUid(user.uid) || !streak) return null;
    const seededAt = '2026-01-01T00:00:00.000Z';
    const unlocked: Record<string, string> = {};
    for (const id of getEarnedIds({
      uid: DEMO_UID,
      allCompletions,
      streak,
      totalPoints: totals.totalPoints,
    })) {
      unlocked[id] = seededAt;
    }
    return { uid: DEMO_UID, unlocked, updatedAt: seededAt };
  }, [user, streak, allCompletions, totals.totalPoints]);
  const visibleAchievementRecord = achievementRecord ?? demoAchievementRecord;
  const xpProgress = getXPProgress(totals.totalPoints);
  const personalizationProfile = useMemo(
    () => (allCompletions.length > 0 ? buildPersonalizationProfile(allCompletions) : null),
    [allCompletions],
  );
  const insights: InsightMessage[] = useMemo(
    () => generateInsights(allCompletions, streak, personalizationProfile),
    [allCompletions, streak, personalizationProfile],
  );

  // Category counts across all completions
  const catCounts: Record<Category, number> = Object.fromEntries(
    ALL_CATEGORIES.map((c) => [c, 0]),
  ) as Record<Category, number>;
  for (const c of allCompletions) {
    const ch = CHALLENGES.find((x) => x.id === c.challengeId);
    if (ch) catCounts[ch.category]++;
  }
  const totalCompleted = totals.totalCompleted;

  const load = useCallback(async () => {
    if (!user) return;
    // Demo user — completions are already in the store; skip refetch that
    // would clobber them with an empty result from a fake uid.
    if (isDemoUid(user.uid)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [completions, record] = await Promise.all([
        getAllCompletions(user.uid).catch(() => []),
        getAchievementRecord(user.uid).catch(() => null),
      ]);
      setAllCompletions(completions);
      if (record) setAchievementRecord(record);
    } catch (e) {
      console.warn('ProgressScreen load error:', e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Generate weekly narrative once per ISO week
  useEffect(() => {
    if (weekCompletions.length === 0) return;
    const d = new Date();
    const weekKey = `${d.getFullYear()}-W${String(Math.ceil((d.getDate() - d.getDay() + 10) / 7)).padStart(2, '0')}`;
    if (weeklyNarrativeDate === weekKey) return;
    getWeeklyNarrative(weekCompletions, streak)
      .then((narrative) => {
        if (narrative) setWeeklyNarrative(narrative, weekKey);
      })
      .catch(() => {});
  }, [weekCompletions.length, streak?.current]);

  useEffect(() => {
    load();
  }, [load]);

  const isNewUser = allCompletions.length === 0;

  if (isNewUser) {
    // Nothing to summarise yet — everything below the fold would be zeros and
    // an empty week chart, which reads as "the app is broken". Show a warm
    // pointer back to the Home tab where they can take their first action.
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.emptyContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.emptyEmoji} accessibilityElementsHidden importantForAccessibility="no">
          📈
        </Text>
        <Text style={styles.emptyTitle} accessibilityRole="header">
          Nothing to chart yet
        </Text>
        <Text style={styles.emptyText}>
          {`Complete today's challenge and your streak, weekly rhythm, and category breakdown will start showing up here.`}
        </Text>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={isLoading} onRefresh={load} tintColor={Colors.primary} />
      }
    >
      {/* ── Hero stats row ─────────────────────────────────────────── */}
      <View style={styles.heroRow}>
        <Card style={styles.heroCard} elevated>
          <Text style={styles.heroValue}>{totalCompleted}</Text>
          <Text style={styles.heroLabel}>wins 🏆</Text>
        </Card>
        <Card style={[styles.heroCard, { backgroundColor: Colors.streakLight, borderWidth: 0 }]}>
          <Text style={[styles.heroValue, { color: Colors.streak }]}>{streak?.current ?? 0}</Text>
          <Text style={[styles.heroLabel, { color: Colors.streak }]}>streak 🔥</Text>
        </Card>
        <Card style={[styles.heroCard, { backgroundColor: Colors.xpLight, borderWidth: 0 }]}>
          <Text style={[styles.heroValue, { color: Colors.xp }]}>{totals.totalPoints}</Text>
          <Text style={[styles.heroLabel, { color: Colors.xp }]}>XP ⭐</Text>
        </Card>
      </View>

      {/* ── XP progress bar ────────────────────────────────────────── */}
      <Card style={styles.section}>
        <XPBar totalXP={totals.totalPoints} />
      </Card>

      {/* ── This week chart ────────────────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('progress.week')}
        </Text>
        <WeekBarChart completions={weekCompletions} />
        <Text style={styles.weekSummary}>{weekCompletions.length} / 7 days completed</Text>
      </Card>

      {/* ── Weekly AI narrative ───────────────────────────────────── */}
      {weeklyNarrative ? (
        <Card style={styles.section}>
          <Text style={styles.narrativeLabel}>✦ Week in review</Text>
          <Text style={styles.narrativeText}>{weeklyNarrative}</Text>
        </Card>
      ) : null}

      {/* ── 14-week history calendar ───────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('progress.history')}
        </Text>
        <CompletionCalendar completions={allCompletions} />
      </Card>

      {/* ── Streak card ────────────────────────────────────────────── */}
      {streak && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {t('progress.streak')}
          </Text>
          <View style={styles.streakRow}>
            <View style={styles.streakStat}>
              <Text style={[styles.streakBig, { color: Colors.streak }]}>{streak.current}</Text>
              <Text style={styles.streakStatLabel}>current</Text>
            </View>
            <View style={styles.streakDivider} />
            <View style={styles.streakStat}>
              <Text style={styles.streakBig}>{streak.longest}</Text>
              <Text style={styles.streakStatLabel}>best 🏅</Text>
            </View>
            <View style={styles.streakDivider} />
            <View style={styles.streakStat}>
              <Text style={styles.streakBig}>{streak.totalDays}</Text>
              <Text style={styles.streakStatLabel}>total days</Text>
            </View>
          </View>
          <View style={[styles.graceChip, { backgroundColor: graceConfig.bg }]}>
            <Text style={styles.graceIcon}>{graceConfig.icon}</Text>
            <Text style={[styles.graceLabel, { color: graceConfig.color }]}>
              {graceConfig.label}
            </Text>
          </View>
        </Card>
      )}

      {/* ── Category consistency ───────────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('progress.categories')}
        </Text>
        <View style={styles.catList}>
          {ALL_CATEGORIES.map((cat, i) => (
            <AnimatedCategoryBar
              key={cat}
              category={cat}
              count={catCounts[cat]}
              total={Math.max(totalCompleted, 1)}
              delay={i * 80}
            />
          ))}
        </View>
      </Card>

      {/* ── Insights ──────────────────────────────────────────────── */}
      {insights.length > 0 && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {t('progress.insights')}
          </Text>
          <View style={styles.insightList}>
            {insights.map((insight) => (
              <View
                key={insight.id}
                style={[
                  styles.insightItem,
                  insight.category && {
                    backgroundColor: CategoryLightColors[insight.category] ?? Colors.cardAlt,
                  },
                ]}
              >
                <Text style={styles.insightIcon}>{insight.icon}</Text>
                <View style={styles.insightCopy}>
                  <Text style={styles.insightText}>{insight.text}</Text>
                  <Text style={styles.insightEvidence}>{insight.evidence}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* ── Achievements ──────────────────────────────────────────── */}
      {visibleAchievementRecord &&
        Object.entries(ACHIEVEMENT_GROUP_LABELS).map(([group, label]) => {
          const groupAchievements = ACHIEVEMENTS.filter((a) => a.group === group);
          return (
            <Card key={group} style={styles.section}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                {label}
              </Text>
              <View style={styles.achievementList}>
                {groupAchievements.map((def) => (
                  <AchievementCard
                    key={def.id}
                    def={def}
                    unlockedAt={visibleAchievementRecord.unlocked[def.id]}
                  />
                ))}
              </View>
            </Card>
          );
        })}

      {/* ── Recent history ─────────────────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('progress.recent')}
        </Text>
        {allCompletions.length === 0 ? (
          <Text style={styles.empty}>{t('common.empty')}</Text>
        ) : (
          <View style={styles.historyList}>
            {allCompletions.slice(0, 10).map((completion, i) => {
              const challenge = CHALLENGES.find((c) => c.id === completion.challengeId);
              if (!challenge) return null;
              const color = CategoryColors[challenge.category];
              const light = CategoryLightColors[challenge.category];

              return (
                <View key={`${completion.date}-${i}`} style={styles.historyItem}>
                  <View style={[styles.historyIcon, { backgroundColor: light }]}>
                    <Text style={styles.historyEmoji}>{challenge.emoji}</Text>
                  </View>
                  <View style={styles.historyText}>
                    <Text style={styles.historyTitle}>{challenge.title}</Text>
                    <Text style={styles.historyDate}>{formatDate(completion.date)}</Text>
                  </View>
                  <Text style={styles.historyPts}>
                    +{(completion.pointsEarned ?? 0) + (completion.bonusPoints ?? 0)}⭐
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  achievementList: { gap: 10 },
  catList: { gap: 14 },
  container: { backgroundColor: Colors.background, flex: 1 },
  content: { gap: 16, padding: 20, paddingBottom: 48 },
  empty: { color: Colors.textSecondary, fontSize: 14, paddingVertical: 12, textAlign: 'center' },
  emptyContent: {
    alignItems: 'center',
    flexGrow: 1,
    gap: 10,
    justifyContent: 'center',
    padding: 32,
  },

  emptyEmoji: { fontSize: 56, marginBottom: 4 },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 320,
    paddingHorizontal: 8,
    textAlign: 'center',
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  graceChip: {
    alignItems: 'center',
    borderRadius: 10,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },

  graceIcon: { fontSize: 16 },
  graceLabel: { fontSize: 13, fontWeight: '600' },

  heroCard: { alignItems: 'center', flex: 1, gap: 6, paddingVertical: 20, padding: 12 },

  heroLabel: { color: Colors.textSecondary, fontSize: 12, fontWeight: '500', textAlign: 'center' },
  heroRow: { flexDirection: 'row', gap: 10 },

  heroValue: { color: Colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  historyDate: { color: Colors.textSecondary, fontSize: 12 },
  historyEmoji: { fontSize: 20 },
  historyIcon: {
    alignItems: 'center',
    borderRadius: 12,
    flexShrink: 0,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  historyItem: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  historyList: { gap: 14 },
  historyPts: { color: Colors.streak, flexShrink: 0, fontSize: 12, fontWeight: '700' },
  historyText: { flex: 1, gap: 2 },

  historyTitle: { color: Colors.text, fontSize: 14, fontWeight: '600' },

  insightCopy: { flex: 1, gap: 4 },
  insightEvidence: { color: Colors.textSecondary, fontSize: 12, lineHeight: 17 },
  insightIcon: { fontSize: 20 },
  insightItem: {
    alignItems: 'flex-start',
    backgroundColor: Colors.cardAlt,
    borderRadius: 12,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  insightList: { gap: 10 },
  insightText: { color: Colors.text, flex: 1, fontSize: 13, lineHeight: 20 },

  narrativeLabel: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },

  narrativeText: {
    color: Colors.text,
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 22,
  },
  section: { gap: 14 },
  sectionTitle: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  streakBig: { color: Colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  streakDivider: { backgroundColor: Colors.border, height: 40, width: 1 },
  streakRow: { alignItems: 'center', flexDirection: 'row' },
  streakStat: { alignItems: 'center', flex: 1, gap: 4 },
  streakStatLabel: { color: Colors.textSecondary, fontSize: 11, fontWeight: '500' },

  weekSummary: { color: Colors.textSecondary, fontSize: 13, textAlign: 'center' },
});
