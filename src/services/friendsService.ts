/**
 * Friends Service
 *
 * Social layer built on short, shareable friend codes so users can connect
 * without exposing emails. Data model:
 *
 *   users/{uid}.friendCode            — the user's own code (lazy-generated)
 *   friendCodes/{CODE} → { uid }      — reverse lookup, code → uid
 *   users/{uid}/friends/{friendUid}   — friendship edge (mirrored to both users)
 *
 * Friend stats are read live from users/{uid} + streaks/{uid} so they stay
 * current without duplicating data.
 */

import {
  doc, getDoc, setDoc, deleteDoc, collection, getDocs,
} from 'firebase/firestore';
import { db } from './firebase';
import { Friend, FriendSummary, StreakRecord, UserProfile } from '../types';
import { todayStr } from '../utils/date';

// ─── Friend code ──────────────────────────────────────────────────────────

// No ambiguous chars (0/O, 1/I) — easier to read aloud and type
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

const randomCode = (): string => {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
};

/** Returns the user's friend code, generating + persisting one on first use. */
export const getOrCreateFriendCode = async (uid: string): Promise<string> => {
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  const existing = snap.exists() ? (snap.data() as any).friendCode : undefined;
  if (existing) return existing;

  // Find a free code (collisions are rare; a few attempts is plenty)
  let code = randomCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const taken = await getDoc(doc(db, 'friendCodes', code));
    if (!taken.exists()) break;
    code = randomCode();
  }

  await Promise.all([
    setDoc(doc(db, 'friendCodes', code), { uid }),
    setDoc(userRef, { friendCode: code }, { merge: true }),
  ]);
  return code;
};

// ─── Add / remove ─────────────────────────────────────────────────────────

export class FriendError extends Error {}

/** Resolve a friend code and create a mirrored friendship. Returns the new friend. */
export const addFriendByCode = async (
  myUid: string,
  myDisplayName: string,
  rawCode: string
): Promise<Friend> => {
  const code = rawCode.trim().toUpperCase();
  if (code.length !== CODE_LENGTH) {
    throw new FriendError('That code doesn’t look right — codes are 6 characters.');
  }

  const codeSnap = await getDoc(doc(db, 'friendCodes', code));
  if (!codeSnap.exists()) {
    throw new FriendError('No one found with that code. Double-check and try again.');
  }
  const friendUid = (codeSnap.data() as { uid: string }).uid;

  if (friendUid === myUid) {
    throw new FriendError('That’s your own code! Share it with a friend instead.');
  }

  const alreadyRef = doc(db, 'users', myUid, 'friends', friendUid);
  if ((await getDoc(alreadyRef)).exists()) {
    throw new FriendError('You’re already friends with them.');
  }

  const friendProfileSnap = await getDoc(doc(db, 'users', friendUid));
  if (!friendProfileSnap.exists()) {
    throw new FriendError('That account no longer exists.');
  }
  const friendProfile = friendProfileSnap.data() as UserProfile;
  const since = new Date().toISOString();

  // Mirror the edge to both users so each can list their own friends
  await Promise.all([
    setDoc(alreadyRef, {
      uid: friendUid,
      displayName: friendProfile.displayName,
      since,
    } as Friend),
    setDoc(doc(db, 'users', friendUid, 'friends', myUid), {
      uid: myUid,
      displayName: myDisplayName,
      since,
    } as Friend),
  ]);

  return { uid: friendUid, displayName: friendProfile.displayName, since };
};

/** Remove a friendship from both sides. */
export const removeFriend = async (myUid: string, friendUid: string): Promise<void> => {
  await Promise.all([
    deleteDoc(doc(db, 'users', myUid, 'friends', friendUid)),
    deleteDoc(doc(db, 'users', friendUid, 'friends', myUid)),
  ]);
};

// ─── Read ─────────────────────────────────────────────────────────────────

export const getFriends = async (uid: string): Promise<Friend[]> => {
  const snap = await getDocs(collection(db, 'users', uid, 'friends'));
  return snap.docs.map(d => d.data() as Friend);
};

/** Assemble a friend's live stats from their profile + streak docs. */
export const getFriendSummary = async (friend: Friend): Promise<FriendSummary> => {
  const [profileSnap, streakSnap] = await Promise.all([
    getDoc(doc(db, 'users', friend.uid)),
    getDoc(doc(db, 'streaks', friend.uid)),
  ]);

  const profile = profileSnap.exists() ? (profileSnap.data() as UserProfile) : null;
  const streak = streakSnap.exists() ? (streakSnap.data() as StreakRecord) : null;

  return {
    uid: friend.uid,
    displayName: profile?.displayName ?? friend.displayName,
    currentStreak: streak?.current ?? 0,
    longestStreak: streak?.longest ?? 0,
    totalCompleted: profile?.totalCompleted ?? 0,
    totalPoints: profile?.totalPoints ?? 0,
    completedToday: streak?.lastCompletedDate === todayStr(),
  };
};

/** Convenience: load all friends with their live stats, sorted by streak. */
export const getFriendsWithStats = async (uid: string): Promise<FriendSummary[]> => {
  const friends = await getFriends(uid);
  const summaries = await Promise.all(friends.map(getFriendSummary));
  return summaries.sort((a, b) => b.currentStreak - a.currentStreak);
};
