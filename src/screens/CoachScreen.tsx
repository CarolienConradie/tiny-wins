import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/colors';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { useChapterStore } from '../store/chapterStore';
import { useLanguage } from '../hooks/useLanguage';
import { useCoachStore } from '../store/coachStore';
import { useAppStore } from '../store/useAppStore';
import { buildPersonalizationProfile } from '../services/personalizationService';
import { summarizeCompletions } from '../services/progressService';
import { getCoachReply } from '../services/aiService';
import {
  saveCoachMessage,
  loadCoachConversation,
  clearCoachConversation,
} from '../services/coachService';
import { CHAPTER_MAP } from '../constants/chapters';
import { CoachContext, CoachMessage, Category } from '../types';
import { isPublicDemo } from '../services/publicDemo';

const CATEGORY_LABELS: Record<Category, string> = {
  health: 'Health',
  social: 'Social',
  mindfulness: 'Mindfulness',
  productivity: 'Productivity',
  environment: 'Environment',
};

const STARTERS = [
  'I keep losing my streak. Help?',
  'How do I make this a real habit?',
  "I'm not feeling motivated today.",
  'Help me plan my week.',
];

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const CoachScreen: React.FC = () => {
  const publicDemo = isPublicDemo();
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { user, profile } = useAuthStore();
  const { streak, allCompletions } = useChallengeStore();
  const { activeChapter } = useChapterStore();
  const { messages, addMessage, clear } = useCoachStore();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  // Load conversation from Firestore on mount and merge with local
  useEffect(() => {
    if (!user) return;
    loadCoachConversation(user.uid)
      .then((remote) => {
        if (remote.length === 0) return;
        // Only load if local is empty (first launch) to avoid duplicates
        const local = useAppStore.getState().messages;
        if (local.length === 0) {
          remote.forEach((m) => addMessage(m));
        }
      })
      .catch(() => {});
  }, [user?.uid]);

  const context: CoachContext = useMemo(() => {
    const totals = summarizeCompletions(allCompletions);
    const profileData =
      allCompletions.length > 0 ? buildPersonalizationProfile(allCompletions) : null;
    let topCategory: string | null = null;
    if (profileData) {
      let best = -1;
      (Object.entries(profileData.categoryCompletions) as [Category, number][]).forEach(
        ([cat, n]) => {
          if (n > best) {
            best = n;
            topCategory = CATEGORY_LABELS[cat];
          }
        },
      );
      if (best <= 0) topCategory = null;
    }
    return {
      displayName: profile?.displayName || user?.displayName || 'friend',
      currentStreak: streak?.current ?? 0,
      longestStreak: streak?.longest ?? 0,
      totalCompleted: totals.totalCompleted,
      totalPoints: totals.totalPoints,
      recentWeekCount: profileData?.recentWeekCount ?? 0,
      topCategory,
      activeChapterTitle: activeChapter
        ? (CHAPTER_MAP[activeChapter.chapterId]?.title ?? null)
        : null,
    };
  }, [profile, user, streak, allCompletions, activeChapter]);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;
      setInput('');

      const userMsg: CoachMessage = {
        id: newId(),
        role: 'user',
        text: trimmed,
        createdAt: new Date().toISOString(),
      };
      addMessage(userMsg);
      setSending(true);
      requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));

      let coachMsg: CoachMessage;
      try {
        const history = [...useAppStore.getState().messages];
        const reply = await getCoachReply(history, context);
        coachMsg = { id: newId(), role: 'coach', text: reply, createdAt: new Date().toISOString() };
      } catch {
        coachMsg = {
          id: newId(),
          role: 'coach',
          text: "Sorry — I couldn't think of a reply just now. Try again in a moment?",
          createdAt: new Date().toISOString(),
        };
      } finally {
        setSending(false);
        requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
      }
      addMessage(coachMsg);
      if (user) {
        saveCoachMessage(user.uid, coachMsg).catch(() => {});
        saveCoachMessage(user.uid, userMsg).catch(() => {});
      }
    },
    [sending, context, addMessage, user],
  );

  const confirmClear = () => {
    Alert.alert('Clear conversation?', 'This removes your chat history with the coach.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          clear();
          if (user) clearCoachConversation(user.uid).catch(() => {});
        },
      },
    ]);
  };

  const isEmpty = messages.length === 0;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 96 : 0}
    >
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {isEmpty ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🧠</Text>
            <Text style={styles.emptyTitle}>Your coach</Text>
            <Text style={styles.emptyText}>
              A space to think out loud about your habits, plan your week, or get unstuck.
              {publicDemo
                ? ' In this public demo, coach replies are examples only.'
                : ' Everything you share stays on your device.'}
            </Text>
            {!publicDemo && (
              <View style={styles.starters}>
                {STARTERS.map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={styles.starterChip}
                    onPress={() => send(s)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`Send suggestion: ${s}`}
                  >
                    <Text style={styles.starterText}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        ) : (
          messages.map((m) => (
            <View
              key={m.id}
              style={[styles.bubble, m.role === 'user' ? styles.userBubble : styles.coachBubble]}
            >
              <Text style={m.role === 'user' ? styles.userText : styles.coachText}>{m.text}</Text>
            </View>
          ))
        )}

        {sending && (
          <View style={[styles.bubble, styles.coachBubble, styles.typing]}>
            <ActivityIndicator size="small" color={Colors.textSecondary} />
            <Text style={styles.typingText}>Coach is thinking…</Text>
          </View>
        )}
      </ScrollView>

      {!isEmpty && !publicDemo && (
        <TouchableOpacity
          onPress={confirmClear}
          style={styles.clearBtn}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Clear conversation"
          accessibilityHint="Removes your entire chat history with the coach"
        >
          <Text style={styles.clearText}>{t('common.clear')}</Text>
        </TouchableOpacity>
      )}

      {!publicDemo && (
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder={t('coach.input')}
            placeholderTextColor={Colors.textLight}
            value={input}
            onChangeText={setInput}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || sending) && styles.sendBtnDisabled]}
            onPress={() => send(input)}
            disabled={!input.trim() || sending}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Send message"
            accessibilityState={{ disabled: !input.trim() || sending }}
          >
            <Text style={styles.sendText}>↑</Text>
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

/* eslint-disable react-native/sort-styles -- historical grouping preserved for readability */
const styles = StyleSheet.create({
  container: { backgroundColor: Colors.background, flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { gap: 10, padding: 16, paddingBottom: 16 },

  // Empty state
  empty: { alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingTop: 40 },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { color: Colors.text, fontSize: 22, fontWeight: '800' },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    paddingHorizontal: 8,
    textAlign: 'center',
  },
  starters: { gap: 10, marginTop: 12, width: '100%' },
  starterChip: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  starterText: { color: Colors.text, fontSize: 14, fontWeight: '500' },

  // Bubbles
  bubble: {
    borderRadius: 18,
    maxWidth: '85%',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  coachBubble: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.card,
    borderBottomLeftRadius: 4,
    borderColor: Colors.border,
    borderWidth: 1,
  },
  userText: { color: Colors.white, fontSize: 15, lineHeight: 21 },
  coachText: { color: Colors.text, fontSize: 15, lineHeight: 21 },

  typing: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  typingText: { color: Colors.textSecondary, fontSize: 14, fontStyle: 'italic' },

  clearBtn: { alignItems: 'center', paddingVertical: 8 },
  clearText: { color: Colors.textLight, fontSize: 13, fontWeight: '500' },

  // Input
  inputBar: {
    alignItems: 'flex-end',
    backgroundColor: Colors.card,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    paddingBottom: Platform.OS === 'ios' ? 12 : 12,
  },
  input: {
    backgroundColor: Colors.cardAlt,
    borderRadius: 20,
    color: Colors.text,
    flex: 1,
    fontSize: 15,
    maxHeight: 120,
    paddingBottom: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  sendBtn: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendText: { color: Colors.white, fontSize: 22, fontWeight: '700', lineHeight: 24 },
});
