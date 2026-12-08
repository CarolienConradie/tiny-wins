import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/colors';
import { useChapterStore } from '../store/chapterStore';
import { useChallengeStore } from '../store/challengeStore';
import { LIFE_CHAPTERS, CHAPTER_MAP } from '../constants/chapters';
import { useLanguage } from '../hooks/useLanguage';
import { getChapterProgress } from '../services/chapterService';
import { todayStr } from '../utils/date';
import { LifeChapter } from '../types';
import { isPublicDemo } from '../services/publicDemo';

export const ChaptersScreen: React.FC = () => {
  const publicDemo = isPublicDemo();
  const navigation = useNavigation<any>();
  const { activeChapter, completedChapterIds, startChapter, endChapter } = useChapterStore();
  const { allCompletions } = useChallengeStore();
  const { t } = useLanguage();

  const today = todayStr();

  const activeProgress = useMemo(() => {
    if (!activeChapter) return null;
    const chapter = CHAPTER_MAP[activeChapter.chapterId];
    if (!chapter) return null;
    return { chapter, progress: getChapterProgress(activeChapter, chapter, today, allCompletions) };
  }, [activeChapter, allCompletions, today]);

  const handleStart = (chapter: LifeChapter) => {
    if (activeChapter && activeChapter.chapterId !== chapter.id) {
      Alert.alert(
        'Switch chapters?',
        `Starting "${chapter.title}" will end your current chapter. Your completed days are always saved in your history.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Switch',
            style: 'destructive',
            onPress: () => {
              startChapter(chapter.id, today);
              navigation.goBack();
            },
          },
        ],
      );
      return;
    }
    startChapter(chapter.id, today);
    navigation.goBack();
  };

  const handleEnd = () => {
    Alert.alert(
      'End chapter?',
      'You can restart it any time. Your progress so far stays in your history.',
      [
        { text: 'Keep going', style: 'cancel' },
        { text: 'End chapter', style: 'destructive', onPress: endChapter },
      ],
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.intro}>
        Chapters are themed journeys. Start one and your daily challenge leans into that theme until
        you finish.
      </Text>

      {/* ── Active chapter ───────────────────────────────────────────── */}
      {activeProgress && (
        <View style={[styles.activeCard, { borderColor: activeProgress.chapter.accent }]}>
          <View style={styles.activeTop}>
            <Text style={styles.activeEmoji}>{activeProgress.chapter.emoji}</Text>
            <View style={styles.activeHeaderText}>
              <Text style={styles.activeLabel}>{t('chapter.active').toUpperCase()}</Text>
              <Text style={styles.activeTitle}>{activeProgress.chapter.title}</Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor: activeProgress.chapter.accent,
                  width: `${Math.round(activeProgress.progress.fraction * 100)}%`,
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            Day {activeProgress.progress.dayIndex} of {activeProgress.progress.totalDays} ·{' '}
            {activeProgress.progress.completedCount} completed
          </Text>

          {!publicDemo && (
            <TouchableOpacity
              onPress={handleEnd}
              activeOpacity={0.7}
              style={styles.endBtn}
              accessibilityRole="button"
              accessibilityLabel="Finish chapter"
            >
              <Text style={styles.endBtnText}>End chapter</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* ── Catalog ──────────────────────────────────────────────────── */}
      <Text style={styles.sectionLabel}>
        {activeChapter ? t('chapter.switch') : t('chapter.choose')}
      </Text>

      {LIFE_CHAPTERS.map((chapter) => {
        const isActive = activeChapter?.chapterId === chapter.id;
        const isDone = completedChapterIds.includes(chapter.id);
        if (isActive) return null; // shown above

        return (
          <View key={chapter.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={[styles.iconWrap, { backgroundColor: chapter.accent + '22' }]}>
                <Text style={styles.cardEmoji}>{chapter.emoji}</Text>
              </View>
              <View style={styles.cardHeaderText}>
                <View style={styles.titleRow}>
                  <Text style={styles.cardTitle}>{chapter.title}</Text>
                  {isDone && (
                    <Text style={styles.doneTag}>
                      {chapter.badgeEmoji} {t('common.done')}
                    </Text>
                  )}
                </View>
                <Text style={styles.cardSubtitle}>{chapter.subtitle}</Text>
              </View>
            </View>

            <Text style={styles.cardDesc}>{chapter.description}</Text>

            {!publicDemo && (
              <TouchableOpacity
                onPress={() => handleStart(chapter)}
                activeOpacity={0.85}
                style={[styles.startBtn, { backgroundColor: chapter.accent }]}
                accessibilityRole="button"
                accessibilityLabel={`Start ${chapter.title}`}
              >
                <Text style={styles.startBtnText}>
                  {isDone ? t('chapter.restart') : t('chapter.start')} →
                </Text>
              </TouchableOpacity>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
};

/* eslint-disable react-native/sort-styles -- historical grouping preserved for readability */
const styles = StyleSheet.create({
  container: { backgroundColor: Colors.background, flex: 1 },
  content: { gap: 16, padding: 20, paddingBottom: 48 },

  intro: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },

  // Active chapter
  activeCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    borderWidth: 2,
    gap: 14,
    padding: 20,
  },
  activeTop: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  activeEmoji: { fontSize: 40 },
  activeHeaderText: { flex: 1, gap: 2 },
  activeLabel: {
    color: Colors.textLight,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  activeTitle: { color: Colors.text, fontSize: 20, fontWeight: '700' },

  progressTrack: {
    backgroundColor: Colors.border,
    borderRadius: 5,
    height: 10,
    overflow: 'hidden',
  },
  progressFill: { borderRadius: 5, height: '100%' },
  progressText: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600' },
  endBtn: { alignSelf: 'flex-start', paddingVertical: 4 },
  endBtnText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600' },

  // Catalog
  sectionLabel: {
    color: Colors.textLight,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderRadius: 20,
    borderWidth: 1,
    gap: 12,
    padding: 18,
  },
  cardTop: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 16,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  cardEmoji: { fontSize: 28 },
  cardHeaderText: { flex: 1, gap: 2 },
  titleRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  cardTitle: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  doneTag: { color: Colors.success, fontSize: 12, fontWeight: '700' },
  cardSubtitle: { color: Colors.textSecondary, fontSize: 13, fontWeight: '500' },
  cardDesc: { color: Colors.textSecondary, fontSize: 14, lineHeight: 21 },

  startBtn: {
    alignItems: 'center',
    borderRadius: 14,
    height: 46,
    justifyContent: 'center',
    marginTop: 2,
  },
  startBtnText: { color: Colors.white, fontSize: 15, fontWeight: '700' },
});
