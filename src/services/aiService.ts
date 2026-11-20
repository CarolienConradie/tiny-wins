import {
  Challenge,
  CoachContext,
  CoachMessage,
  CompletedChallenge,
  PersonalizationProfile,
  StreakRecord,
} from '../types';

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

export async function getDailyCoachingMessage(
  _challenge: Challenge,
  _streak: StreakRecord | null,
  _personalization: PersonalizationProfile | null,
): Promise<string> {
  return pick(FAKE_COACHING);
}

export async function getReflectionQuestion(
  _challenge: Challenge,
  _note: string | undefined,
): Promise<string> {
  return pick(FAKE_QUESTIONS);
}

export async function getAIReflectionResponse(
  _challenge: Challenge,
  _question: string,
  _userAnswer: string,
): Promise<string> {
  return pick(FAKE_RESPONSES);
}

export async function getWeeklyNarrative(
  weekCompletions: CompletedChallenge[],
  _streak: StreakRecord | null,
): Promise<string> {
  if (weekCompletions.length === 0) return '';
  return pick(FAKE_NARRATIVES);
}

export async function getCoachReply(
  _history: CoachMessage[],
  _context: CoachContext,
): Promise<string> {
  return pick(FAKE_COACH_REPLIES);
}
