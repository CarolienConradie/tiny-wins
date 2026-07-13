import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';

const db = admin.firestore();

async function sendPush(token: string, title: string, body: string): Promise<void> {
  await admin.messaging().send({
    token,
    notification: { title, body },
    apns: { payload: { aps: { sound: 'default' } } },
    android: { notification: { sound: 'default' } },
  });
}

export const sendDailyReminders = onSchedule(
  { schedule: 'every day 08:00', timeZone: 'UTC' },
  async () => {
    const users = await db.collection('users').get();

    const results = await Promise.allSettled(
      users.docs.map(async (doc) => {
        const data = doc.data();
        const pushToken = data.pushToken;
        if (!pushToken || data.notificationsEnabled === false) return;

        await sendPush(
          pushToken,
          '🌱 Your TinyWin awaits',
          'One small challenge. One step closer to your best self.'
        );
      })
    );

    const failed = results.filter(r => r.status === 'rejected').length;
    if (failed > 0) {
      console.warn(`Failed to send ${failed} daily reminders`);
    }
  }
);

export const sendWeeklyNudge = onSchedule(
  { schedule: 'every wednesday 12:00', timeZone: 'UTC' },
  async () => {
    const users = await db.collection('users').get();

    const results = await Promise.allSettled(
      users.docs.map(async (doc) => {
        const data = doc.data();
        const pushToken = data.pushToken;
        if (!pushToken || data.notificationsEnabled === false) return;

        const streak = (await db.doc(`streaks/${doc.id}`).get()).data();
        const days = streak?.current ?? 0;

        await sendPush(
          pushToken,
          days > 0
            ? `🔥 ${days}-day streak — keep going!`
            : '🌱 Midweek check-in',
          days > 0
            ? 'You\'re on a roll! One more challenge today keeps the streak alive.'
            : 'Small wins, big life. Your challenge for today is waiting.'
        );
      })
    );

    const failed = results.filter(r => r.status === 'rejected').length;
    if (failed > 0) {
      console.warn(`Failed to send ${failed} weekly nudges`);
    }
  }
);
