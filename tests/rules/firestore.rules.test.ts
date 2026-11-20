import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import { initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';

const PROJECT = 'demo-tinywins-rules';
const VICTIM = 'victim-uid';
const ATTACKER = 'attacker-uid';

let env: RulesTestEnvironment;

const rules = readFileSync(join(__dirname, '../../firestore.rules'), 'utf8');

async function seed(fn: (db: firebase.firestore.Firestore) => Promise<void>) {
  await env.withSecurityRulesDisabled(async (context) => {
    await fn(context.firestore() as firebase.firestore.Firestore);
  });
}

async function isAllowed(fn: () => Promise<unknown>): Promise<boolean> {
  try {
    await fn();
    return true;
  } catch {
    return false;
  }
}

async function expectAllowed(fn: () => Promise<unknown>) {
  expect(await isAllowed(fn)).toBe(true);
}

async function expectDenied(fn: () => Promise<unknown>) {
  expect(await isAllowed(fn)).toBe(false);
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT,
    firestore: { host: '127.0.0.1', port: 8080, rules },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
});

describe('user profile authorization', () => {
  it('lets the owner read a doc that still carries a legacy email field', async () => {
    await seed((db) =>
      db.doc(`users/${VICTIM}`).set({
        uid: VICTIM,
        displayName: 'Victim',
        email: 'victim@private.invalid',
      }),
    );

    const victim = env.authenticatedContext(VICTIM).firestore() as firebase.firestore.Firestore;
    const snap = await victim.doc(`users/${VICTIM}`).get();
    expect(snap.data()?.email).toBe('victim@private.invalid');
  });

  it('does not expose legacy email fields to other signed-in users', async () => {
    await seed((db) =>
      db.doc(`users/${VICTIM}`).set({
        uid: VICTIM,
        displayName: 'Victim',
        email: 'victim@private.invalid',
      }),
    );

    const attacker = env.authenticatedContext(ATTACKER).firestore() as firebase.firestore.Firestore;
    await expectDenied(() => attacker.doc(`users/${VICTIM}`).get());
  });

  it('allows a normal displayName update but rejects a forged score jump', async () => {
    await seed((db) =>
      db.doc(`users/${VICTIM}`).set({
        uid: VICTIM,
        displayName: 'Victim',
        totalCompleted: 3,
        totalPoints: 40,
      }),
    );

    const victim = env.authenticatedContext(VICTIM).firestore() as firebase.firestore.Firestore;
    await expectAllowed(() => victim.doc(`users/${VICTIM}`).set({ displayName: 'Renamed' }, { merge: true }));
    await expectAllowed(() =>
      victim.doc(`users/${VICTIM}`).set({ totalCompleted: 4, totalPoints: 65 }, { merge: true }),
    );
    await expectDenied(() =>
      victim.doc(`users/${VICTIM}`).set({ totalCompleted: 9999, totalPoints: 999999 }, { merge: true }),
    );
  });

  it('does not allow collection enumeration of user profiles', async () => {
    const attacker = env.authenticatedContext(ATTACKER).firestore() as firebase.firestore.Firestore;
    await expectDenied(() => attacker.collection('users').get());
  });
});

describe('streak authorization', () => {
  it('allows a normal first completion and next-day increment', async () => {
    const victim = env.authenticatedContext(VICTIM).firestore() as firebase.firestore.Firestore;
    await expectAllowed(() =>
      victim.doc(`streaks/${VICTIM}`).set({
        uid: VICTIM,
        current: 1,
        longest: 1,
        totalDays: 1,
        lastCompletedDate: '2026-11-20',
        graceDayActive: false,
        updatedAt: '2026-11-20T10:00:00.000Z',
      }),
    );
    await expectAllowed(() =>
      victim.doc(`streaks/${VICTIM}`).set({
        uid: VICTIM,
        current: 2,
        longest: 2,
        totalDays: 2,
        lastCompletedDate: '2026-11-21',
        graceDayActive: false,
        updatedAt: '2026-11-21T10:00:00.000Z',
      }),
    );
  });

  it('rejects a forged streak value on create and update', async () => {
    const victim = env.authenticatedContext(VICTIM).firestore() as firebase.firestore.Firestore;
    await expectDenied(() =>
      victim.doc(`streaks/${VICTIM}`).set({
        uid: VICTIM,
        current: 9999,
        longest: 9999,
        totalDays: 9999,
        lastCompletedDate: '2026-11-20',
        graceDayActive: false,
        updatedAt: '2026-11-20T10:00:00.000Z',
      }),
    );

    await seed((db) =>
      db.doc(`streaks/${VICTIM}`).set({
        uid: VICTIM,
        current: 3,
        longest: 3,
        totalDays: 3,
        lastCompletedDate: '2026-11-20',
        graceDayActive: false,
        updatedAt: '2026-11-20T10:00:00.000Z',
      }),
    );
    await expectDenied(() =>
      victim.doc(`streaks/${VICTIM}`).set({
        uid: VICTIM,
        current: 9999,
        longest: 9999,
        totalDays: 9999,
        lastCompletedDate: '2026-11-21',
        graceDayActive: false,
        updatedAt: '2026-11-21T10:00:00.000Z',
      }),
    );
  });

  it('does not allow collection enumeration of streaks', async () => {
    const attacker = env.authenticatedContext(ATTACKER).firestore() as firebase.firestore.Firestore;
    await expectDenied(() => attacker.collection('streaks').get());
  });
});

describe('friend code authorization', () => {
  it('allows a known-code lookup but not enumeration or anonymous access', async () => {
    await seed(async (db) => {
      await db.doc('friendCodes/ABC123').set({ uid: VICTIM, createdAt: 'x' });
      await db.doc('friendCodes/XYZ789').set({ uid: ATTACKER, createdAt: 'x' });
    });

    const attacker = env.authenticatedContext(ATTACKER).firestore() as firebase.firestore.Firestore;
    await expectAllowed(() => attacker.doc('friendCodes/ABC123').get());
    await expectDenied(() => attacker.collection('friendCodes').get());
    const anon = env.unauthenticatedContext().firestore() as firebase.firestore.Firestore;
    await expectDenied(() => anon.collection('friendCodes').get());
  });
});

describe('daily challenge authorization', () => {
  it('does not let another user overwrite a victim assignment', async () => {
    await seed((db) =>
      db.doc(`dailyChallenges/${VICTIM}_2026-11-20`).set({
        uid: VICTIM,
        date: '2026-11-20',
        challengeId: 'c1',
      }),
    );

    const attacker = env.authenticatedContext(ATTACKER).firestore() as firebase.firestore.Firestore;
    await expectDenied(() =>
      attacker
        .doc(`dailyChallenges/${VICTIM}_2026-11-20`)
        .set({ uid: ATTACKER, date: '2026-11-20', challengeId: 'evil' }, { merge: true }),
    );
  });

  it('lets the owner swap their own assignment', async () => {
    await seed((db) =>
      db.doc(`dailyChallenges/${VICTIM}_2026-11-20`).set({
        uid: VICTIM,
        date: '2026-11-20',
        challengeId: 'c1',
      }),
    );

    const victim = env.authenticatedContext(VICTIM).firestore() as firebase.firestore.Firestore;
    await expectAllowed(() =>
      victim.doc(`dailyChallenges/${VICTIM}_2026-11-20`).set({ challengeId: 'c2' }, { merge: true }),
    );
  });
});

describe('history and AI support collections', () => {
  it('lets the owner delete history but not another user', async () => {
    await seed((db) =>
      db.doc('challengeHistory/h1').set({
        uid: VICTIM,
        date: '2026-11-20',
        challengeId: 'c1',
        completedAt: 'x',
      }),
    );
    const victim = env.authenticatedContext(VICTIM).firestore() as firebase.firestore.Firestore;
    await expectAllowed(() => victim.doc('challengeHistory/h1').delete());

    await seed((db) =>
      db.doc('challengeHistory/h2').set({
        uid: VICTIM,
        date: '2026-11-20',
        challengeId: 'c1',
        completedAt: 'x',
      }),
    );
    const attacker = env.authenticatedContext(ATTACKER).firestore() as firebase.firestore.Firestore;
    await expectDenied(() => attacker.doc('challengeHistory/h2').delete());
  });

  it('lets the owner write coach conversations but no client can write rate-limit counters', async () => {
    const victim = env.authenticatedContext(VICTIM).firestore() as firebase.firestore.Firestore;
    await expectAllowed(() =>
      victim.doc(`coachConversations/${VICTIM}/messages/m1`).set({ text: 'hello' }),
    );
    await expectDenied(() => victim.doc('rateLimit_coach/r1').set({ uid: VICTIM, count: 1 }));
  });
});
