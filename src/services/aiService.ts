// Talks to the Messages API over plain fetch rather than @anthropic-ai/sdk.
//
// The SDK is a Node library: its credential chain imports `node:fs`, which
// Metro cannot resolve for a native target, so the whole iOS/Android bundle
// failed with "Unable to resolve module node:fs". A dynamic `import()` did not
// help — Metro has no code splitting, so it pulls a dynamic import into the
// same bundle eagerly. One POST to one endpoint needs no SDK, and fetch is
// identical on web and native.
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

// ── Messages API over fetch ───────────────────────────────────────────────

const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-opus-5-5';
const ANTHROPIC_VERSION = '2023-06-01';

// A phone drops off wifi mid-request all the time; without a deadline the
// promise just never settles and the caller's spinner spins forever.
const REQUEST_TIMEOUT_MS = 30_000;

/** The slice of the Messages API response this module reads. */
interface MessagesResponse {
  content?: Array<{ type: string; text?: string }>;
  stop_reason?: string;
}

interface ClaudeRequest {
  prompt?: string;
  system?: string;
  messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
  maxTokens: number;
}

/** Concatenate all text blocks, ignoring non-text (e.g. thinking) blocks. */
function extractText(response: MessagesResponse): string | null {
  const text = (response.content ?? [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text ?? '')
    .join('')
    .trim();
  return text.length > 0 ? text : null;
}

async function callClaude(req: ClaudeRequest): Promise<string | null> {
  if (!apiKey) return null;

  const messages = req.messages ?? [{ role: 'user' as const, content: req.prompt ?? '' }];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
        // Required when the caller is a browser origin, which the web build is.
        // Ignored on native, where there is no CORS preflight.
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: req.maxTokens,
        // Thinking is always on for this model and its tokens count against
        // max_tokens, so these ceilings are far above the few dozen tokens of
        // prose we actually want back — too low and the budget is spent before
        // the first text block, which reads as an empty response. Low effort
        // keeps the reasoning (and the latency) short for what are one- or
        // two-sentence writing tasks.
        output_config: { effort: 'low' },
        ...(req.system ? { system: req.system } : {}),
        messages,
      }),
    });

    if (!res.ok) {
      console.warn('[aiService] Claude API error:', res.status, await res.text());
      return null;
    }

    const body = (await res.json()) as MessagesResponse;
    // A safety decline returns HTTP 200 with no text, so check before reading.
    if (body.stop_reason === 'refusal') return null;
    return extractText(body);
  } catch (err) {
    console.warn('[aiService] Claude API error:', err);
    return null;
  } finally {
    clearTimeout(timer);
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

  const result = await callClaude({
    prompt: `Write a brief, warm 1-2 sentence motivational message for someone about to do their daily micro-habit challenge.

Challenge: "${challenge.title}" — ${challenge.description} (${challenge.category}, ${challenge.duration ?? 'a few minutes'})${hardLine}${streakLine}

Rules: Write ONLY the message — no intro, no quotes, no labels. Be specific to the challenge. Avoid opening with "You've got this" or "Today is the day". Sound like a thoughtful friend, not an app notification.`,
    maxTokens: 4000,
  });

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

  const result = await callClaude({
    prompt: `Write ONE short reflection question for someone who just completed this micro-habit challenge.

Challenge: "${challenge.title}" — ${challenge.description} (${challenge.category})${noteCtx}

Rules: Write ONLY the question — one sentence, genuinely curious, specific to this challenge. Not generic ("How did that feel?"). Not a yes/no question.`,
    maxTokens: 4000,
  });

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
  const result = await callClaude({
    prompt: `A person just completed a daily micro-habit challenge and answered a reflection question. Write a brief, warm 1-2 sentence response.

Challenge: "${challenge.title}"
Question asked: "${question}"
Their answer: "${userAnswer}"

Rules: Write ONLY the response. Acknowledge something specific from their answer. Be warm but not sycophantic. Sound like a thoughtful coach, not a chatbot.`,
    maxTokens: 4000,
  });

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

  const result = await callClaude({
    prompt: `Write a 2-3 sentence weekly narrative for someone reviewing their micro-habit progress.

They completed ${days}/7 days this week.${streakLine}

Rules: Write ONLY the narrative. Be warm but honest — if they only completed 1-2 days, acknowledge that without fake praise. If they completed 5+, celebrate it. Sound like a supportive coach. No bullet points, no headers.`,
    maxTokens: 4000,
  });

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
  if (!apiKey) return pick(FAKE_COACH_REPLIES);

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

  // callClaude already swallows network, HTTP and refusal failures into null,
  // so there is nothing left to catch here.
  const reply = await callClaude({ system, messages, maxTokens: 8000 });
  return reply ?? pick(FAKE_COACH_REPLIES);
}
