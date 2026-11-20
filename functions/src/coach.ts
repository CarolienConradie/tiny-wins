import { onCall } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import Anthropic from '@anthropic-ai/sdk';

const db = admin.firestore();

// Rate limiter: 10 calls/user/day
const RATE_LIMIT_COLLECTION = 'rateLimit_coach';
const MAX_DAILY_CALLS = 10;

async function checkRateLimit(uid: string): Promise<boolean> {
  const today = new Date().toISOString().split('T')[0];
  const ref = db.collection(RATE_LIMIT_COLLECTION).doc(`${uid}_${today}`);
  const snap = await ref.get();

  if (!snap.exists) {
    await ref.set({ count: 1, uid, date: today });
    return true;
  }

  const data = snap.data()!;
  if (data.count >= MAX_DAILY_CALLS) return false;

  await ref.update({ count: admin.firestore.FieldValue.increment(1) });
  return true;
}

function getAnthropicClient(): Anthropic | null {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;
  return new Anthropic({ apiKey });
}

function buildSystemPrompt(context: Record<string, unknown>): string {
  return `You are a warm, supportive habit coach for the TinyWins app.
Your tone is encouraging, never judgmental. Keep responses concise (2-4 sentences).

User context:
- Current streak: ${context.currentStreak ?? 'unknown'} days
- Total completions: ${context.totalCompleted ?? 0}
- Active focus areas: ${(context.preferredCategories as string[])?.join(', ') ?? 'none'}

Respond as a calm, knowledgeable friend who celebrates small wins.`;
}

export const coachChat = onCall({ maxInstances: 50 }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new Error('Unauthenticated');

  const allowed = await checkRateLimit(uid);
  if (!allowed) {
    throw new Error('Daily rate limit reached (10 messages/day).');
  }

  const { message, context } = request.data as {
    message: string;
    context: Record<string, unknown>;
  };
  if (!message || typeof message !== 'string') {
    throw new Error('Message is required');
  }

  const client = getAnthropicClient();
  if (!client) {
    return { reply: "I'm taking a little break right now. Check back soon!" };
  }

  const response = await client.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 512,
    system: buildSystemPrompt(context),
    messages: [{ role: 'user', content: message }],
  });

  const reply = response.content[0]?.type === 'text' ? response.content[0].text : '';

  return { reply };
});

export const generateReflection = onCall({ maxInstances: 30 }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new Error('Unauthenticated');

  const { challengeTitle, note } = request.data as {
    challengeTitle: string;
    note?: string;
  };

  const client = getAnthropicClient();
  if (!client) {
    return { question: 'What was the best part of your day?', response: '' };
  }

  const result = await client.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 256,
    system: 'You help users reflect on their daily TinyWins challenges. Keep responses warm and brief (2-3 sentences).',
    messages: [{
      role: 'user',
      content: `The user completed: "${challengeTitle}". ${note ? `Their note: "${note}". ` : ''}Ask one thoughtful follow-up question.`,
    }],
  });

  const question = result.content[0]?.type === 'text' ? result.content[0].text : '';

  return { question, response: '' };
});

export const generateWeeklyNarrative = onCall({ maxInstances: 20 }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new Error('Unauthenticated');

  const { weekCompletions, streak } = request.data as {
    weekCompletions: Array<{ category: string; completedAt: string }>;
    streak: number;
  };

  const client = getAnthropicClient();
  if (!client) {
    return { narrative: 'Keep up the great work! Every small win adds up.' };
  }

  const categories = weekCompletions.map(c => c.category).join(', ');
  const result = await client.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 300,
    system: 'You write warm, insightful weekly summaries for the TinyWins habit app. 3-4 sentences.',
    messages: [{
      role: 'user',
      content: `This week the user completed ${weekCompletions.length} challenges in: ${categories}. Streak: ${streak} days. Write a brief weekly reflection.`,
    }],
  });

  const narrative = result.content[0]?.type === 'text' ? result.content[0].text : '';

  return { narrative };
});
