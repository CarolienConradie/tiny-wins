import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Share,
} from 'react-native';
import { Colors } from '../constants/colors';
import { useLanguage } from '../hooks/useLanguage';
import { useAuthStore } from '../store/authStore';
import { Card } from '../components/Card';
import {
  getOrCreateFriendCode,
  getFriendsWithStats,
  addFriendByCode,
  removeFriend,
  FriendError,
} from '../services/friendsService';
import { FriendSummary } from '../types';
import { isDemoUid } from '../services/demoMode';
import { confirm, showMessage } from '../utils/dialog';

const DEMO_FRIENDS: FriendSummary[] = [
  {
    uid: 'f-maya',
    displayName: 'Maya',
    currentStreak: 21,
    longestStreak: 34,
    totalCompleted: 89,
    totalPoints: 1740,
    completedToday: true,
  },
  {
    uid: 'f-jordan',
    displayName: 'Jordan',
    currentStreak: 14,
    longestStreak: 20,
    totalCompleted: 62,
    totalPoints: 1155,
    completedToday: true,
  },
  {
    uid: 'f-sam',
    displayName: 'Sam',
    currentStreak: 6,
    longestStreak: 12,
    totalCompleted: 41,
    totalPoints: 695,
    completedToday: false,
  },
  {
    uid: 'f-priya',
    displayName: 'Priya',
    currentStreak: 3,
    longestStreak: 9,
    totalCompleted: 27,
    totalPoints: 430,
    completedToday: true,
  },
  {
    uid: 'f-noah',
    displayName: 'Noah',
    currentStreak: 0,
    longestStreak: 15,
    totalCompleted: 33,
    totalPoints: 510,
    completedToday: false,
  },
];

export const FriendsScreen: React.FC = () => {
  const { t } = useLanguage();
  const { user, profile } = useAuthStore();
  const displayName = profile?.displayName || user?.displayName || 'A friend';

  const [myCode, setMyCode] = useState<string | null>(null);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [codeInput, setCodeInput] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    // Demo user — no real backend; show a plausible code and a curated friends list.
    if (isDemoUid(user.uid)) {
      setMyCode('DEM042');
      setFriends(DEMO_FRIENDS);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [code, list] = await Promise.all([
        getOrCreateFriendCode(user.uid).catch(() => null),
        getFriendsWithStats(user.uid).catch(() => null),
      ]);
      setMyCode(code);
      if (list) setFriends(list);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const shareCode = async () => {
    if (!myCode) return;
    try {
      await Share.share({
        message: `Add me on TinyWins! My friend code is ${myCode} — let's keep each other's streaks alive. 🔥`,
      });
    } catch {
      // Share is unavailable (e.g. web) — surface the code so it can be copied
      showMessage('Your friend code', myCode);
    }
  };

  const handleAdd = async () => {
    if (!user || !codeInput.trim() || adding) return;
    setAdding(true);
    try {
      const friend = await addFriendByCode(user.uid, displayName, codeInput);
      setCodeInput('');
      showMessage('Friend added 🎉', `You and ${friend.displayName} are now connected.`);
      await load();
    } catch (e) {
      const msg = e instanceof FriendError ? e.message : 'Could not add friend. Please try again.';
      showMessage('Hmm', msg);
    } finally {
      setAdding(false);
    }
  };

  const confirmRemove = async (friend: FriendSummary) => {
    if (!user) return;
    const ok = await confirm({
      title: `Remove ${friend.displayName}?`,
      message: 'You can always add them again with their code.',
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!ok) return;
    try {
      if (!isDemoUid(user.uid)) await removeFriend(user.uid, friend.uid);
      setFriends((prev) => prev.filter((f) => f.uid !== friend.uid));
    } catch {
      showMessage('Hmm', 'Could not remove friend. Please try again.');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={load} tintColor={Colors.primary} />
      }
    >
      {/* ── My code ──────────────────────────────────────────────────── */}
      <Card elevated style={styles.codeCard}>
        <Text style={styles.codeLabel}>{t('friends.yourCode').toUpperCase()}</Text>
        {myCode ? (
          <Text style={styles.code}>{myCode}</Text>
        ) : (
          <ActivityIndicator color={Colors.primary} style={{ marginVertical: 8 }} />
        )}
        <TouchableOpacity
          onPress={shareCode}
          style={styles.shareBtn}
          activeOpacity={0.85}
          disabled={!myCode}
          accessibilityRole="button"
          accessibilityLabel="Copy friend code"
          accessibilityState={{ disabled: !myCode }}
        >
          <Text style={styles.shareBtnText}>{t('friends.share')}</Text>
        </TouchableOpacity>
        <Text style={styles.codeHint}>{t('friends.codeHint')}</Text>
      </Card>

      {/* ── Add friend ───────────────────────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('friends.addFriend')}
        </Text>
        <View style={styles.addRow}>
          <TextInput
            style={styles.input}
            placeholder={t('friends.enterCode')}
            placeholderTextColor={Colors.textLight}
            value={codeInput}
            onChangeText={(t) => setCodeInput(t.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
          />
          <TouchableOpacity
            style={[styles.addBtn, (!codeInput.trim() || adding) && styles.addBtnDisabled]}
            onPress={handleAdd}
            disabled={!codeInput.trim() || adding}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Add friend"
            accessibilityState={{ disabled: !codeInput.trim() || adding }}
          >
            {adding ? (
              <ActivityIndicator size="small" color={Colors.white} />
            ) : (
              <Text style={styles.addBtnText}>{t('common.add')}</Text>
            )}
          </TouchableOpacity>
        </View>
      </Card>

      {/* ── Friends list ─────────────────────────────────────────────── */}
      <Text style={styles.listLabel}>
        {friends.length > 0 ? `${t('friends.title')} · ${friends.length}` : t('friends.title')}
      </Text>

      {loading && friends.length === 0 ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 20 }} />
      ) : friends.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>👋</Text>
          <Text style={styles.emptyText}>{t('friends.empty')}</Text>
        </View>
      ) : (
        friends.map((friend) => (
          <TouchableOpacity
            key={friend.uid}
            onLongPress={() => confirmRemove(friend)}
            activeOpacity={0.9}
            accessibilityRole="button"
            accessibilityLabel={`Remove friend ${friend.displayName}`}
          >
            <Card style={styles.friendRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{friend.displayName[0]?.toUpperCase() ?? '?'}</Text>
              </View>
              <View style={styles.friendInfo}>
                <Text style={styles.friendName}>{friend.displayName}</Text>
                <Text style={styles.friendMeta}>
                  {friend.totalCompleted} wins · best {friend.longestStreak} 🔥
                </Text>
              </View>
              <View style={styles.friendStreak}>
                <Text
                  style={[
                    styles.streakNum,
                    { color: friend.completedToday ? Colors.streak : Colors.textLight },
                  ]}
                >
                  {friend.currentStreak}
                </Text>
                <Text style={styles.streakLabel}>
                  {friend.completedToday ? '🔥 today' : 'streak'}
                </Text>
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}

      {friends.length > 0 && (
        <Text style={styles.removeHint}>Long-press a friend to remove them.</Text>
      )}
    </ScrollView>
  );
};

/* eslint-disable react-native/sort-styles -- historical grouping preserved for readability */
const styles = StyleSheet.create({
  container: { backgroundColor: Colors.background, flex: 1 },
  content: { gap: 16, padding: 20, paddingBottom: 48 },

  // My code
  codeCard: { alignItems: 'center', gap: 10 },
  codeLabel: {
    color: Colors.textLight,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  code: {
    color: Colors.text,
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: 6,
    paddingLeft: 6, // optical balance for letter-spacing
  },
  shareBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    marginTop: 2,
    paddingHorizontal: 28,
    paddingVertical: 12,
  },
  shareBtnText: { color: Colors.white, fontSize: 15, fontWeight: '700' },
  codeHint: { color: Colors.textSecondary, fontSize: 12 },

  // Sections
  section: { gap: 12 },
  sectionTitle: { color: Colors.text, fontSize: 16, fontWeight: '700' },

  addRow: { flexDirection: 'row', gap: 10 },
  input: {
    backgroundColor: Colors.cardAlt,
    borderRadius: 12,
    color: Colors.text,
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 3,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  addBtn: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 12,
    justifyContent: 'center',
    minWidth: 72,
    paddingHorizontal: 22,
  },
  addBtnDisabled: { opacity: 0.4 },
  addBtnText: { color: Colors.white, fontSize: 15, fontWeight: '700' },

  // List
  listLabel: {
    color: Colors.textLight,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  empty: { alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 24 },
  emptyEmoji: { fontSize: 40 },
  emptyText: { color: Colors.textSecondary, fontSize: 14, lineHeight: 21, textAlign: 'center' },

  friendRow: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  avatar: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 15,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  avatarText: { color: Colors.white, fontSize: 18, fontWeight: '700' },
  friendInfo: { flex: 1, gap: 2 },
  friendName: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  friendMeta: { color: Colors.textSecondary, fontSize: 13 },
  friendStreak: { alignItems: 'center', minWidth: 56 },
  streakNum: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  streakLabel: { color: Colors.textSecondary, fontSize: 11, fontWeight: '500' },

  removeHint: {
    color: Colors.textLight,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
    textAlign: 'center',
  },
});
