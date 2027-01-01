/**
 * Runs the app's own modules against the real security rules.
 *
 * The unit tests mock Firestore and the rules tests write hand-built documents,
 * so neither notices when the rules reject a read or write the app depends on.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';

const mockFirebase: { db: unknown } = { db: null };

jest.mock('../../src/services/firebase', () => ({
  get db() {
    return mockFirebase.db;
  },
}));

jest.mock('../../src/services/demoMode', () => ({
  DEMO_UID: 'demo-user',
  isDemoUid: () => false,
  isFirebaseConfigured: () => true,
}));

import { completeChallenge, getAllCompletions } from '../../src/services/challengeService';
import { saveCoachMessage } from '../../src/services/coachService';
import { getOrAssignDailyChallenge } from '../../src/services/challengeEngine';
import { getStreakRecord } from '../../src/services/streakService';
import { getAchievementRecord } from '../../src/services/achievementService';
import { deleteAllUserData, exportUserData } from '../../src/services/dataExportService';
import {
  addFriendByCode,
  getFriendsWithStats,
  getOrCreateFriendCode,
} from '../../src/services/friendsService';
import { offsetDateKey, todayStr } from '../../src/utils/date';

const UID = 'realUser1';
const FRIEND = 'realUser2';

let env: RulesTestEnvironment;

const actAs = (uid: string) => {
  mockFirebase.db = env.authenticatedContext(uid).firestore();
};

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-tinywins-rules',
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules: readFileSync(join(__dirname, '../../firestore.rules'), 'utf8'),
    },
  });
});

afterAll(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await db.doc(`users/${UID}`).set({ uid: UID, displayName: 'Ana' });
    await db.doc(`users/${FRIEND}`).set({ uid: FRIEND, displayName: 'Ben' });
  });
  actAs(UID);
});

describe('a real account on its first day', () => {
  it('reads an empty history without being rejected', async () => {
    await expect(getAllCompletions(UID)).resolves.toEqual([]);
  });

  it('is assigned a challenge that stays the same on the next read', async () => {
    const first = await getOrAssignDailyChallenge(UID, todayStr(), null, null);
    const second = await getOrAssignDailyChallenge(UID, todayStr(), null, null);
    expect(second.id).toBe(first.id);
  });

  it('saves a completion that has no note', async () => {
    const challenge = await getOrAssignDailyChallenge(UID, todayStr(), null, null);
    await completeChallenge(UID, challenge.id);

    expect((await getAllCompletions(UID)).map((c) => c.challengeId)).toEqual([challenge.id]);
    expect((await getStreakRecord(UID))?.current).toBe(1);
    expect((await getAchievementRecord(UID)).unlocked).toHaveProperty('first_win');
  });

  it('saves a completion when the daily assignment never reached Firestore', async () => {
    await completeChallenge(UID, 'h1', 'with a note');
    expect((await getAllCompletions(UID))[0].note).toBe('with a note');
  });

  it('saves the grace day as used, then resets on the next missed day', async () => {
    const seedStreak = (graceDayActive: boolean) =>
      env.withSecurityRulesDisabled((context) =>
        context
          .firestore()
          .doc(`streaks/${UID}`)
          .set({
            uid: UID,
            current: 5,
            longest: 5,
            totalDays: 5,
            lastCompletedDate: offsetDateKey(todayStr(), -2),
            graceDayActive,
            updatedAt: '2026-01-01',
          }),
      );

    await seedStreak(false);
    await completeChallenge(UID, 'h1');
    expect(await getStreakRecord(UID)).toMatchObject({ current: 6, graceDayActive: true });

    await env.withSecurityRulesDisabled((context) =>
      context.firestore().doc(`challengeHistory/${UID}_${todayStr()}`).delete(),
    );
    await seedStreak(true);
    await completeChallenge(UID, 'h1');
    expect(await getStreakRecord(UID)).toMatchObject({ current: 1, graceDayActive: false });
  });

  it('counts a win once when its save is retried', async () => {
    await completeChallenge(UID, 'h1');
    await completeChallenge(UID, 'h1');
    expect(await getAllCompletions(UID)).toHaveLength(1);
    expect((await getStreakRecord(UID))?.totalDays).toBe(1);
  });
});

describe('friends', () => {
  it('lists a friend for both people after a code is used', async () => {
    actAs(FRIEND);
    const code = await getOrCreateFriendCode(FRIEND);
    actAs(UID);
    await addFriendByCode(UID, 'Ana', code);

    expect((await getFriendsWithStats(UID)).map((f) => f.displayName)).toEqual(['Ben']);
    actAs(FRIEND);
    expect((await getFriendsWithStats(FRIEND)).map((f) => f.displayName)).toEqual(['Ana']);
  });
});

describe('leaving', () => {
  const message = { id: 'm1', role: 'user' as const, text: 'hi', createdAt: '2026-01-01' };

  beforeEach(async () => {
    actAs(FRIEND);
    const friendCode = await getOrCreateFriendCode(FRIEND);
    actAs(UID);
    await getOrCreateFriendCode(UID);
    await addFriendByCode(UID, 'Ana', friendCode);
    await getOrAssignDailyChallenge(UID, todayStr(), null, null);
    await completeChallenge(UID, 'h1', 'note');
    await saveCoachMessage(UID, message);
  });

  it('exports everything the account holds', async () => {
    const data = await exportUserData(UID);
    expect(data.profile).toMatchObject({ uid: UID });
    expect(data.completions).toHaveLength(1);
    expect(data.friends).toHaveLength(1);
    expect(data.coachMessages).toHaveLength(1);
  });

  it('deletes an account with years of history', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await Promise.all(
        Array.from({ length: 800 }, (_, i) => {
          const date = offsetDateKey('2026-01-01', -i);
          const owned = { uid: UID, date, challengeId: 'h1' };
          return Promise.all([
            db.doc(`challengeHistory/${UID}_${date}`).set(owned),
            db.doc(`dailyChallenges/${UID}_${date}`).set(owned),
          ]);
        }),
      );
    });
    await deleteAllUserData(UID);
    await env.withSecurityRulesDisabled(async (context) => {
      expect((await context.firestore().collection('challengeHistory').get()).size).toBe(0);
    });
  }, 60_000);

  it('deletes everything about the user and nothing about their friend', async () => {
    await deleteAllUserData(UID);
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      const count = async (path: string) => (await db.collection(path).get()).size;
      expect(await count('challengeHistory')).toBe(0);
      expect(await count('dailyChallenges')).toBe(0);
      expect(await count('streaks')).toBe(0);
      expect(await count('achievements')).toBe(0);
      expect(await count(`coachConversations/${UID}/messages`)).toBe(0);
      expect(await count(`users/${UID}/friends`)).toBe(0);
      expect(await count(`users/${FRIEND}/friends`)).toBe(0);
      expect((await db.collection('users').get()).docs.map((d) => d.id)).toEqual([FRIEND]);
      expect((await db.collection('friendCodes').get()).docs.map((d) => d.data().uid)).toEqual([
        FRIEND,
      ]);
    });
  });
});
