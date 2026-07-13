import { onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';

admin.initializeApp();

// Re-export all function groups
export { coachChat, generateReflection, generateWeeklyNarrative } from './coach';
export { sendDailyReminders, sendWeeklyNudge } from './notifications';
