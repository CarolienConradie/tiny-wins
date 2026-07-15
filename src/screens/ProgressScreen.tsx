import React, { useEffect, useCallback, useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Animated,
} from 'react-native';
import { Colors, CategoryColors, CategoryLightColors } from '../constants/colors';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { getAllCompletions } from '../services/challengeService';
import { isDemoUid } from '../services/demoMode';
import { getAchievementRecord } from '../services/achievementService';
import { getGraceDayStatus } from '../services/streakService';
import { getXPProgress } from '../services/xpService';
import { generateInsights } from '../services/insightService';
import { buildPersonalizationProfile } from '../services/personalizationService';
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
  'health', 'social', 'mindfulness', 'productivity', 'environment',
];

const CATEGORY_LABELS: Record<Category, string> = {
  health: 'Health',
  social: 'Social',
  mindfulness: 'Mindfulness',
  productivity: 'Productivity',
  environment: 'Environment',
};

const GRACE_STATUS_CONFIG = {
  safe:    { color: Colors.success,  bg: Colors.successLight, label: 'Streak safe',    icon: '✅' },
  at_risk: { color: Colors.streak,   bg: Colors.streakLight,  label: 'Grace day active', icon: '⚠️' },
  lost:    { color: Colors.textLight, bg: Colors.cardAlt,     label: 'Streak lost',    icon: '💔' },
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
  row: { gap: 6 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  name: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.text },
  count: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  track: { height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
});

export const ProgressScreen: React.FC = () => {
  const { t } = useLanguage();
  const { user, profile } = useAuthStore();
  const {
    allCompletions, weekCompletions, streak, isLoading, setAllCompletions, setLoading,
    weeklyNarrative, weeklyNarrativeDate, setWeeklyNarrative,
  } = useChallengeStore();

  const [achievementRecord, setAchievementRecord] = useState<AchievementRecord | null>(null);

  const today = new Date().toISOString().split('T')[0];
  const graceDayStatus = getGraceDayStatus(streak, today);
  const graceConfig = GRACE_STATUS_CONFIG[graceDayStatus];
  const xpProgress = getXPProgress(profile?.totalPoints ?? 0);
  const personalizationProfile = useMemo(
    () => allCompletions.length > 0 ? buildPersonalizationProfile(allCompletions) : null,
    [allCompletions]
  );
  const insights: InsightMessage[] = useMemo(
    () => generateInsights(allCompletions, streak, personalizationProfile),
    [allCompletions, streak, personalizationProfile]
  );

  // Category counts across all completions
  const catCounts: Record<Category, number> = Object.fromEntries(
    ALL_CATEGORIES.map(c => [c, 0])
  ) as Record<Category, number>;
  for (const c of allCompletions) {
    const ch = CHALLENGES.find(x => x.id === c.challengeId);
    if (ch) catCounts[ch.category]++;
  }
  const totalCompleted = profile?.totalCompleted ?? 0;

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
      .then(narrative => { if (narrative) setWeeklyNarrative(narrative, weekKey); })
      .catch(() => {});
  }, [weekCompletions.length, streak?.current]);

  useEffect(() => {
    load();
  }, [load]);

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
        <Card style={[styles.heroCard, { backgroundColor: '#FFF8ED', borderWidth: 0 }]}>
          <Text style={[styles.heroValue, { color: '#B07D00' }]}>{profile?.totalPoints ?? 0}</Text>
          <Text style={[styles.heroLabel, { color: '#B07D00' }]}>XP ⭐</Text>
        </Card>
      </View>

      {/* ── XP progress bar ────────────────────────────────────────── */}
      <Card style={styles.section}>
        <XPBar totalXP={profile?.totalPoints ?? 0} />
      </Card>

      {/* ── This week chart ────────────────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>{t('progress.week')}</Text>
        <WeekBarChart completions={weekCompletions} />
        <Text style={styles.weekSummary}>
          {weekCompletions.length} / 7 days completed
        </Text>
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
        <Text style={styles.sectionTitle}>{t('progress.history')}</Text>
        <CompletionCalendar completions={allCompletions} />
      </Card>

      {/* ── Streak card ────────────────────────────────────────────── */}
      {streak && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>{t('progress.streak')}</Text>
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
        <Text style={styles.sectionTitle}>{t('progress.categories')}</Text>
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
          <Text style={styles.sectionTitle}>{t('progress.insights')}</Text>
          <View style={styles.insightList}>
            {insights.map(insight => (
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
                <Text style={styles.insightText}>{insight.text}</Text>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* ── Achievements ──────────────────────────────────────────── */}
      {achievementRecord && Object.entries(ACHIEVEMENT_GROUP_LABELS).map(([group, label]) => {
        const groupAchievements = ACHIEVEMENTS.filter(a => a.group === group);
        return (
          <Card key={group} style={styles.section}>
            <Text style={styles.sectionTitle}>{label}</Text>
            <View style={styles.achievementList}>
              {groupAchievements.map(def => (
                <AchievementCard
                  key={def.id}
                  def={def}
                  unlockedAt={achievementRecord.unlocked[def.id]}
                />
              ))}
            </View>
          </Card>
        );
      })}

      {/* ── Recent history ─────────────────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>{t('progress.recent')}</Text>
        {allCompletions.length === 0 ? (
          <Text style={styles.empty}>{t('common.empty')}</Text>
        ) : (
          <View style={styles.historyList}>
            {allCompletions.slice(0, 10).map((completion, i) => {
              const challenge = CHALLENGES.find(c => c.id === completion.challengeId);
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
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 48, gap: 16 },

  heroRow: { flexDirection: 'row', gap: 10 },
  heroCard: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 20, padding: 12 },
  heroValue: { fontSize: 28, fontWeight: '800', color: Colors.text, letterSpacing: -0.5 },
  heroLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500', textAlign: 'center' },

  section: { gap: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },

  weekSummary: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },

  narrativeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  narrativeText: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 22,
    fontStyle: 'italic',
  },

  streakRow: { flexDirection: 'row', alignItems: 'center' },
  streakStat: { flex: 1, alignItems: 'center', gap: 4 },
  streakDivider: { width: 1, height: 40, backgroundColor: Colors.border },
  streakBig: { fontSize: 28, fontWeight: '800', color: Colors.text, letterSpacing: -0.5 },
  streakStatLabel: { fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },
  graceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  graceIcon: { fontSize: 16 },
  graceLabel: { fontSize: 13, fontWeight: '600' },

  catList: { gap: 14 },

  insightList: { gap: 10 },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.cardAlt,
    borderRadius: 12,
    padding: 12,
  },
  insightIcon: { fontSize: 20 },
  insightText: { flex: 1, fontSize: 13, color: Colors.text, lineHeight: 20 },

  achievementList: { gap: 10 },

  historyList: { gap: 14 },
  historyItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  historyIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  historyEmoji: { fontSize: 20 },
  historyText: { flex: 1, gap: 2 },
  historyTitle: { fontSize: 14, fontWeight: '600', color: Colors.text },
  historyDate: { fontSize: 12, color: Colors.textSecondary },
  historyPts: { fontSize: 12, color: Colors.streak, fontWeight: '700', flexShrink: 0 },

  empty: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', paddingVertical: 12 },
});
