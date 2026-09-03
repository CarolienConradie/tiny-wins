// Runtime dep is dynamic-imported below — @anthropic-ai/sdk is ~200 kB
// gzipped and only needed on Home (for the daily coaching message) and Coach
// (for chat replies), never on Login / Signup / cold-boot. Keeping the type
// import here means the compiler still checks call sites without pulling
// the SDK into the initial JS bundle.
import type Anthropic from '@anthropic-ai/sdk';
import {
  Challenge,
  CoachContext,
  CoachMessage,
  CompletedChallenge,
  PersonalizationProfile,
  StreakRecord,
} from '../types';

const apiKey = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;

// ── Fake responses for when no API key is configured ─────────────────────

const FAKE_COACHING: string[] = [
  "Today's challenge is deceptively powerful — micro-habits like this build the muscle memory of showing up. Do it once, and you'll want to do it again.",
  'Five minutes of intentional effort today is worth more than an hour of planning tomorrow. Your challenge is waiting.',
  'Each challenge you complete is a quiet signal to your brain: I keep my commitments. Today is another chance to prove that.',
  "The resistance you feel before starting is normal — it's also temporary. Once you begin, you're already 80% done.",
  "Small things compound. Today's win looks tiny, but string enough of them together and you'll look back amazed.",
];

const FAKE_QUESTIONS: string[] = [
  'What made this particular challenge feel easy or hard today?',
  'If you were to rate your focus during this challenge on a scale of 1–10, what would it be and why?',
  'Did anything surprise you while doing this challenge?',
  'How might doing this regularly change something in your daily life?',
];

const FAKE_RESPONSES: string[] = [
  "That kind of honest self-observation is rare. The fact that you're noticing these patterns means you're already changing them.",
  'What you just described is exactly how real habits form — not through willpower, but through this kind of quiet awareness. Keep going.',
  "That's a genuinely useful insight. Bring that same curiosity to tomorrow's challenge and see what else you notice.",
];

const FAKE_NARRATIVES: string[] = [
  "You showed up this week, and that's the whole game. Each completion was a small act of integrity toward yourself. Rest today knowing you've built something real.",
  "Consistency at this scale doesn't feel dramatic, but it is. You're rewriting what feels normal for you — one tiny win at a time.",
];

const FAKE_COACH_REPLIES: string[] = [
  "I hear you. The honest truth is that motivation follows action, not the other way around — so let's make the next step small enough that you can't say no. What's one tiny thing you could do today?",
  "That's a really common place to be, and it's not a failure — it's information. When in the day do you have the most energy? Let's anchor your challenge to that window.",
  "Progress isn't about never missing — it's about how quickly you return. You're here, which means you've already returned. What would make tomorrow 1% easier?",
];

function pick(arr: string[]): string {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── Client factory ────────────────────────────────────────────────────────

let clientPromise: Promise<Anthropic> | null = null;

function createClient(): Promise<Anthropic> | null {
  if (!apiKey) return null;
  if (clientPromise) return clientPromise;
  clientPromise = import('@anthropic-ai/sdk').then(
    (mod) =>
      new mod.default({
        apiKey,
        dangerouslyAllowBrowser: true,
      }),
  );
  return clientPromise;
}

/** Concatenate all text blocks from a response, ignoring non-text (e.g. thinking) blocks. */
function extractText(response: Anthropic.Message): string | null {
  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();
  return text.length > 0 ? text : null;
}

async function callClaude(prompt: string, maxTokens: number): Promise<string | null> {
  const clientP = createClient();
  if (!clientP) return null;

  try {
    const client = await clientP;
    const response = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }],
    });
    return extractText(response);
  } catch (err) {
    console.warn('[aiService] Claude API error:', err);
    return null;
  }
}

// ── Public API ────────────────────────────────────────────────────────────

/**
 * Returns a 1-2 sentence morning coaching message tailored to today's challenge.
 * Cached by the caller — call once per day, not on every render.
 */
export async function getDailyCoachingMessage(
  challenge: Challenge,
  streak: StreakRecord | null,
  _personalization: PersonalizationProfile | null,
): Promise<string> {
  const streakLine =
    streak?.current && streak.current > 1 ? ` They're on a ${streak.current}-day streak.` : '';
  const hardLine = challenge.difficulty === 'hard' ? ' This is a harder challenge for them.' : '';

  const result = await callClaude(
    `Write a brief, warm 1-2 sentence motivational message for someone about to do their daily micro-habit challenge.

Challenge: "${challenge.title}" — ${challenge.description} (${challenge.category}, ${challenge.duration ?? 'a few minutes'})${hardLine}${streakLine}

Rules: Write ONLY the message — no intro, no quotes, no labels. Be specific to the challenge. Avoid opening with "You've got this" or "Today is the day". Sound like a thoughtful friend, not an app notification.`,
    120,
  );

  return result ?? pick(FAKE_COACHING);
}

/**
 * Returns a single reflection question to show after challenge completion.
 */
export async function getReflectionQuestion(
  challenge: Challenge,
  note: string | undefined,
): Promise<string> {
  const noteCtx = note ? `\nThey noted while completing it: "${note}"` : '';

  const result = await callClaude(
    `Write ONE short reflection question for someone who just completed this micro-habit challenge.

Challenge: "${challenge.title}" — ${challenge.description} (${challenge.category})${noteCtx}

Rules: Write ONLY the question — one sentence, genuinely curious, specific to this challenge. Not generic ("How did that feel?"). Not a yes/no question.`,
    80,
  );

  return result ?? pick(FAKE_QUESTIONS);
}

/**
 * Returns Claude's response to the user's written reflection.
 */
export async function getAIReflectionResponse(
  challenge: Challenge,
  question: string,
  userAnswer: string,
): Promise<string> {
  const result = await callClaude(
    `A person just completed a daily micro-habit challenge and answered a reflection question. Write a brief, warm 1-2 sentence response.

Challenge: "${challenge.title}"
Question asked: "${question}"
Their answer: "${userAnswer}"

Rules: Write ONLY the response. Acknowledge something specific from their answer. Be warm but not sycophantic. Sound like a thoughtful coach, not a chatbot.`,
    120,
  );

  return result ?? pick(FAKE_RESPONSES);
}

/**
 * Returns a 2-3 sentence narrative summary of the user's week.
 * Shown on the Progress screen.
 */
export async function getWeeklyNarrative(
  weekCompletions: CompletedChallenge[],
  streak: StreakRecord | null,
): Promise<string> {
  if (weekCompletions.length === 0) return '';

  const days = weekCompletions.length;
  const streakLine = streak?.current ? ` Current streak: ${streak.current} days.` : '';

  const result = await callClaude(
    `Write a 2-3 sentence weekly narrative for someone reviewing their micro-habit progress.

They completed ${days}/7 days this week.${streakLine}

Rules: Write ONLY the narrative. Be warm but honest — if they only completed 1-2 days, acknowledge that without fake praise. If they completed 5+, celebrate it. Sound like a supportive coach. No bullet points, no headers.`,
    150,
  );

  return result ?? pick(FAKE_NARRATIVES);
}

/**
 * Multi-turn coach reply. Takes the full conversation history plus a snapshot
 * of the user's stats so replies stay grounded and personal.
 */
export async function getCoachReply(
  history: CoachMessage[],
  context: CoachContext,
): Promise<string> {
  const clientP = createClient();
  if (!clientP) return pick(FAKE_COACH_REPLIES);

  const system = `You are a warm, grounded habit coach inside "TinyWins", an app for small daily challenges across health, social, mindfulness, productivity, and environment.

About the person you're coaching:
- Name: ${context.displayName}
- Current streak: ${context.currentStreak} days (best ever: ${context.longestStreak})
- Total challenges completed: ${context.totalCompleted}
- Completed in the last 7 days: ${context.recentWeekCount}
- Strongest category: ${context.topCategory ?? 'not enough data yet'}
- Active chapter: ${context.activeChapterTitle ?? 'none'}

How to coach:
- Be concise — 2-4 sentences. This is a phone chat, not an essay.
- Be specific to their stats above; reference them naturally when relevant.
- Favor one small, concrete next step over generic encouragement.
- Be honest and kind. No toxic positivity, no clichés, no bullet lists.
- Ask a focused follow-up question when it helps them think.`;

  const messages = history.map((m) => ({
    role: (m.role === 'coach' ? 'assistant' : 'user') as 'assistant' | 'user',
    content: m.text,
  }));

  try {
    const client = await clientP;
    const response = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 400,
      system,
      messages,
    });
    return extractText(response) ?? pick(FAKE_COACH_REPLIES);
  } catch (err) {
    console.warn('[aiService] Coach reply error:', err);
    return pick(FAKE_COACH_REPLIES);
  }
}
