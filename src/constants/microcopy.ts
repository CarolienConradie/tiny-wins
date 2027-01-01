/**
 * Microcopy — single source of truth for all user-facing copy.
 *
 * Voice: warm, honest, unhurried. No hype, no corporate speak.
 * The app is a gentle companion, not a productivity drill sergeant.
 */

export const COPY = {
  // ── Splash ───────────────────────────────────────────────────────────────
  splash: {
    tagline: 'small steps, big life',
  },

  // ── Auth ─────────────────────────────────────────────────────────────────
  auth: {
    loginTitle: 'Welcome back',
    loginSubtitle: 'Good to see you again.',
    signupTitle: 'Start small.',
    signupSubtitle: 'One tiny win a day adds up to a whole life.',
    loginCta: 'Sign in',
    signupCta: 'Create account',
    noAccount: 'New here?',
    hasAccount: 'Already have an account?',
    signupLink: 'Create an account',
    loginLink: 'Sign in',
  },

  // ── Onboarding ────────────────────────────────────────────────────────────
  onboarding: {
    title: 'What matters most to you?',
    subtitle: "Pick the areas you'd like to focus on. We'll tailor your daily challenges to match.",
    skipCta: 'Include everything',
    continueCta: "Let's go →",
    skipHint: 'Select any that resonate, or skip to include all.',
  },

  // ── Home ──────────────────────────────────────────────────────────────────
  home: {
    loadingChallenge: 'Finding your challenge…',
    completedFooter: "You showed up. That's the whole thing. 🌿",
    defaultFooter: "One tiny win today. That's all it takes. ✨",
    streakBest: (n: number) => `🏅 Personal best: ${n}-day streak`,
    weekSummary: (n: number) => `${n} of 7 days — keep the thread going`,
  },

  // ── Daily Challenge ───────────────────────────────────────────────────────
  challenge: {
    sectionTitle: "Today's challenge",
    tipLabel: '💡 A little tip',
    noteLabel: 'Leave a note (optional)',
    noteHint: 'How did it go? Even one word counts.',
    notePlaceholder: 'Write something…',
    completedNoteLabel: '📝 Your reflection',
    beforeCta: 'I did it ✓',
    afterCta: 'See how you did →',
    beforeFooter: 'No pressure. Just see how it feels.',
    afterFooter: 'You showed up for yourself today. That matters. 🌿',
    pointsPreview: (pts: number) => `Complete this to earn ⭐ ${pts} points`,
    earnedLabel: (pts: number) => `You earned ⭐ ${pts} points`,
    bonusLabel: (bonus: number) => ` (+${bonus} bonus)`,
    loadingEmpty: 'Loading your challenge…',
  },

  // ── Completion ────────────────────────────────────────────────────────────
  completion: {
    headline: 'Tiny Win!',
    messages: [
      "You did something kind for yourself today. That's everything.",
      'Small actions, repeated, become who you are.',
      'One tiny win. Real and yours.',
      'This is what progress looks like — simple and steady.',
      "You showed up. That's the hardest part.",
      'Momentum is built one day at a time.',
      'Done is enough. You showed up.',
      'Small steps matter. That was one of them.',
      'The effort counts. Always.',
      "You're building something real, one day at a time.",
    ],
    pointsLabel: 'Points earned',
    backCta: 'Back to home',
    progressCta: 'View my progress →',
    achievementUnlocked: 'New achievement',
    streakLabel: 'Current streak',
  },

  // ── Progress ──────────────────────────────────────────────────────────────
  progress: {
    thisWeek: 'This week',
    streak: 'Streak',
    categories: 'Category consistency',
    insights: "What we've noticed",
    achievements: 'Achievements',
    history: 'Recent history',
    emptyHistory: 'Your first win is waiting today. 🌱',
    graceLabels: {
      safe: 'Streak safe',
      at_risk: 'Streak at risk — complete today to protect it',
      lost: 'Streak lost — start fresh today',
    },
  },

  // ── Profile ───────────────────────────────────────────────────────────────
  profile: {
    focusTitle: 'Your focus areas',
    focusDesc: 'These shape your daily challenge. Change them any time.',
    allHint: 'All categories included.',
    saveCta: 'Save preferences',
    aboutTitle: 'About TinyWins',
    aboutText:
      "TinyWins believes in the power of small, consistent actions. One meaningful thing a day — that's all it takes to build a life you love.",
    notificationsTitle: 'Daily reminder',
    notificationsDesc: 'A gentle nudge at your chosen time.',
    signOut: 'Sign out',
    version: 'Version 1.0.0',
    heart: 'Made with 🌱',
  },

  // ── Notifications ─────────────────────────────────────────────────────────
  notifications: {
    dailyTitles: [
      'Your tiny win is waiting 🌱',
      'One small thing today',
      'Ready for your daily challenge?',
      'Small steps, big life ✨',
      'A tiny win a day…',
    ],
    dailyBodies: [
      "Just a few minutes. That's all it takes.",
      "You've been building something. Keep going.",
      "Today's challenge is ready for you.",
      "One tiny win today. You've got this.",
      'Small steps matter — including this one.',
    ],
    midweekNudges: [
      { title: 'Small steps matter', body: 'Every tiny win adds up to something real.' },
      { title: 'Done is enough', body: "You don't need to be perfect. Just show up." },
      { title: "You're building something", body: 'Consistency is quiet work. Keep going.' },
      { title: 'One tiny win', body: "That's all you need today." },
    ],
    timeLabels: {
      7: '7:00 AM — early bird',
      8: '8:00 AM — morning',
      9: '9:00 AM — mid-morning',
      12: '12:00 PM — midday',
      18: '6:00 PM — evening',
      19: '7:00 PM — wind-down',
      20: '8:00 PM — night owl',
    } as Record<number, string>,
    permissionDenied:
      "You've turned off notifications. You can enable them in your device settings.",
    enabledMsg: '✓ Reminder set',
    disabledMsg: 'Reminder turned off',
  },

  // ── Empty states ──────────────────────────────────────────────────────────
  empty: {
    noHistory: 'No wins yet — your first one is waiting today. 🌱',
    noInsights: 'Keep showing up — your patterns will reveal themselves.',
    loading: 'Just a moment…',
  },
};
