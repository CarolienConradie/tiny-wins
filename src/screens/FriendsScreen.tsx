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
  Alert,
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

const DEMO_FRIENDS: FriendSummary[] = [
  { uid: 'f-maya',   displayName: 'Maya',   currentStreak: 21, longestStreak: 34, totalCompleted: 89, totalPoints: 1740, completedToday: true  },
  { uid: 'f-jordan', displayName: 'Jordan', currentStreak: 14, longestStreak: 20, totalCompleted: 62, totalPoints: 1155, completedToday: true  },
  { uid: 'f-sam',    displayName: 'Sam',    currentStreak:  6, longestStreak: 12, totalCompleted: 41, totalPoints:  695, completedToday: false },
  { uid: 'f-priya',  displayName: 'Priya',  currentStreak:  3, longestStreak:  9, totalCompleted: 27, totalPoints:  430, completedToday: true  },
  { uid: 'f-noah',   displayName: 'Noah',   currentStreak:  0, longestStreak: 15, totalCompleted: 33, totalPoints:  510, completedToday: false },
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
        getFriendsWithStats(user.uid).catch(() => []),
      ]);
      setMyCode(code);
      setFriends(list);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const shareCode = async () => {
    if (!myCode) return;
    try {
      await Share.share({
        message: `Add me on TinyWins! My friend code is ${myCode} — let's keep each other's streaks alive. 🔥`,
      });
    } catch {
      // Share is unavailable (e.g. web) — surface the code so it can be copied
      Alert.alert('Your friend code', myCode);
    }
  };

  const handleAdd = async () => {
    if (!user || !codeInput.trim() || adding) return;
    setAdding(true);
    try {
      const friend = await addFriendByCode(user.uid, displayName, codeInput);
      setCodeInput('');
      Alert.alert('Friend added 🎉', `You and ${friend.displayName} are now connected.`);
      await load();
    } catch (e) {
      const msg = e instanceof FriendError
        ? e.message
        : 'Could not add friend. Please try again.';
      Alert.alert('Hmm', msg);
    } finally {
      setAdding(false);
    }
  };

  const confirmRemove = (friend: FriendSummary) => {
    Alert.alert(
      `Remove ${friend.displayName}?`,
      'You can always add them again with their code.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            if (!user) return;
            await removeFriend(user.uid, friend.uid).catch(() => {});
            setFriends(prev => prev.filter(f => f.uid !== friend.uid));
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={Colors.primary} />}
    >
      {/* ── My code ──────────────────────────────────────────────────── */}
      <Card elevated style={styles.codeCard}>
        <Text style={styles.codeLabel}>{t('friends.yourCode').toUpperCase()}</Text>
        {myCode ? (
          <Text style={styles.code}>{myCode}</Text>
        ) : (
          <ActivityIndicator color={Colors.primary} style={{ marginVertical: 8 }} />
        )}
        <TouchableOpacity onPress={shareCode} style={styles.shareBtn} activeOpacity={0.85} disabled={!myCode}>
          <Text style={styles.shareBtnText}>{t('friends.share')}</Text>
        </TouchableOpacity>
        <Text style={styles.codeHint}>{t('friends.codeHint')}</Text>
      </Card>

      {/* ── Add friend ───────────────────────────────────────────────── */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>{t('friends.addFriend')}</Text>
        <View style={styles.addRow}>
          <TextInput
            style={styles.input}
            placeholder={t('friends.enterCode')}
            placeholderTextColor={Colors.textLight}
            value={codeInput}
            onChangeText={t => setCodeInput(t.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
          />
          <TouchableOpacity
            style={[styles.addBtn, (!codeInput.trim() || adding) && styles.addBtnDisabled]}
            onPress={handleAdd}
            disabled={!codeInput.trim() || adding}
            activeOpacity={0.85}
          >
            {adding
              ? <ActivityIndicator size="small" color={Colors.white} />
              : <Text style={styles.addBtnText}>{t('common.add')}</Text>}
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
          <Text style={styles.emptyText}>
            {t('friends.empty')}
          </Text>
        </View>
      ) : (
        friends.map(friend => (
          <TouchableOpacity
            key={friend.uid}
            onLongPress={() => confirmRemove(friend)}
            activeOpacity={0.9}
          >
            <Card style={styles.friendRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {friend.displayName[0]?.toUpperCase() ?? '?'}
                </Text>
              </View>
              <View style={styles.friendInfo}>
                <Text style={styles.friendName}>{friend.displayName}</Text>
                <Text style={styles.friendMeta}>
                  {friend.totalCompleted} wins · best {friend.longestStreak} 🔥
                </Text>
              </View>
              <View style={styles.friendStreak}>
                <Text style={[styles.streakNum, { color: friend.completedToday ? Colors.streak : Colors.textLight }]}>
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 48, gap: 16 },

  // My code
  codeCard: { alignItems: 'center', gap: 10 },
  codeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textLight,
    letterSpacing: 1,
  },
  code: {
    fontSize: 40,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: 6,
    paddingLeft: 6, // optical balance for letter-spacing
  },
  shareBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingHorizontal: 28,
    paddingVertical: 12,
    marginTop: 2,
  },
  shareBtnText: { color: Colors.white, fontSize: 15, fontWeight: '700' },
  codeHint: { fontSize: 12, color: Colors.textSecondary },

  // Sections
  section: { gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },

  addRow: { flexDirection: 'row', gap: 10 },
  input: {
    flex: 1,
    backgroundColor: Colors.cardAlt,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 3,
    color: Colors.text,
  },
  addBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 72,
  },
  addBtnDisabled: { opacity: 0.4 },
  addBtnText: { color: Colors.white, fontSize: 15, fontWeight: '700' },

  // List
  listLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 4,
  },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 24, paddingHorizontal: 16 },
  emptyEmoji: { fontSize: 40 },
  emptyText: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 21 },

  friendRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Colors.white, fontSize: 18, fontWeight: '700' },
  friendInfo: { flex: 1, gap: 2 },
  friendName: { fontSize: 16, fontWeight: '700', color: Colors.text },
  friendMeta: { fontSize: 13, color: Colors.textSecondary },
  friendStreak: { alignItems: 'center', minWidth: 56 },
  streakNum: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  streakLabel: { fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },

  removeHint: {
    fontSize: 12,
    color: Colors.textLight,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 4,
  },
});
