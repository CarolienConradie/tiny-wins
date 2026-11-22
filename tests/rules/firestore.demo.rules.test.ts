import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import { initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';

const PROJECT = 'demo-tinywins-demo-rules';
const UID = 'demo-user';
const DATE = '2026-01-01';
const rules = readFileSync(join(__dirname, '../../firestore.demo.rules'), 'utf8');

let env: RulesTestEnvironment;

const paths = [
  `users/${UID}`,
  `users/${UID}/friends/friend-uid`,
  `friendCodes/ABC123`,
  `streaks/${UID}`,
  `dailyChallenges/${UID}_${DATE}`,
  `challengeHistory/${UID}_${DATE}`,
  `achievements/${UID}`,
  `preferences/${UID}`,
  `coachConversations/${UID}`,
  `coachConversations/${UID}/messages/message-1`,
  `rateLimit_coach/${UID}`,
];

async function expectPermissionDenied(fn: () => Promise<unknown>) {
  try {
    await fn();
    throw new Error('Expected permission-denied');
  } catch (error: any) {
    expect(error?.code).toBe('permission-denied');
  }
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

it('denies every read and write path in the public demo database', async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    const admin = context.firestore() as firebase.firestore.Firestore;
    await Promise.all(paths.map((path) => admin.doc(path).set({ uid: UID })));
  });

  const db = env.unauthenticatedContext().firestore() as firebase.firestore.Firestore;

  for (const path of paths) {
    await expectPermissionDenied(() => db.doc(path).get());
    await expectPermissionDenied(() => db.doc(path).set({ uid: UID }));
    await expectPermissionDenied(() => db.doc(path).update({ uid: UID }));
    await expectPermissionDenied(() => db.doc(path).delete());
  }

  await expectPermissionDenied(async () => {
    const batch = db.batch();
    batch.delete(db.doc(`users/${UID}`));
    batch.delete(db.doc(`streaks/${UID}`));
    await batch.commit();
  });

  await expectPermissionDenied(() =>
    db.runTransaction(async (transaction) => {
      transaction.set(db.doc(`preferences/${UID}`), { uid: UID });
    }),
  );
});
