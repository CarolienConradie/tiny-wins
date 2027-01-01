# TinyWins

Daily challenge app — small steps, big life: one small challenge a day picked from your recent activity, with grace-day streaks and XP levels.

[![CI](https://github.com/CarolienConradie/tiny-wins/actions/workflows/ci.yml/badge.svg)](https://github.com/CarolienConradie/tiny-wins/actions/workflows/ci.yml)
[![Deploy](https://github.com/CarolienConradie/tiny-wins/actions/workflows/deploy.yml/badge.svg)](https://github.com/CarolienConradie/tiny-wins/actions/workflows/deploy.yml)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## Demo

Public demo: https://tiny-wins-public-demo.web.app

It auto-enters seeded data; no sign-in, setup, or credentials. It is read-only, noindexed, backed by a separate Firebase project with deny-all Firestore rules, and makes no external requests.

_(Seeded demo data covers 54 days of history, 30 completions, 755 XP, a 12-day streak, and an active Life Chapter.)_

---

## Highlights

- Deterministic weighted-pool challenge engine with 7-day anti-repeat, adaptive difficulty and Life Chapter bias
- Grace-day streaks, 10 XP levels and 15 achievements driven by validated completion events
- Personal win/XP totals derived from history; client-written score fields are rejected by Firestore rules
- Evidence-backed insights: every claim shows the count, window or streak behind it
- Free-tier verification path: 244 unit tests, 28 Firestore rules tests, 6 Chromium E2E tests and a three-timezone date matrix

---

## 60-second demo script

1. Open the public demo; the banner confirms seeded, read-only data.
2. On Home, read the top insight and the evidence line underneath it.
3. Open Today's challenge to show the seeded prompt; swap and completion controls are absent.
4. Open Progress to show history-derived stats, the weekly chart, the 14-week heatmap, evidence lines and seeded achievements.
5. Open Coach to show curated local copy with no input or client-side model key.
6. Open Profile to show seeded progress without account controls or a Friends entry.

---

## Features

| Feature                       | Description                                                                                                                                                                      |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **🧠 Smart Challenge Engine** | Weighted-pool algorithm with category preferences, anti-repeat (7 days), adaptive difficulty, and Life Chapter focus                                                             |
| **📈 XP & 10 Levels**         | Sprout → Eternal. Bonus XP for streak milestones and achievements                                                                                                                |
| **🔥 Streaks with Grace Day** | Each streak forgives one missed day; a second one resets it. Milestone bonuses from 3 days up to a year                                                                          |
| **🏆 15 Achievements**        | Milestone, streak, category, and XP badges with bonus XP on unlock                                                                                                               |
| **🤖 AI Coach**               | Curated local coaching, post-completion reflection, weekly narratives, and multi-turn chat — no AI key in the app; live model access would need a no-card server proxy (ADR 004) |
| **📊 Progress Analytics**     | XP bar, weekly bar chart, 14-week heatmap calendar, category breakdown, evidence-backed smart insights                                                                           |
| **👥 Social/Friends**         | Shareable 6-char friend codes, mirrored friendships, live streak leaderboard                                                                                                     |
| **🧭 Life Chapters**          | Themed multi-day journeys (Mindful Reset, Move More, Social Spark, etc.) that bias the challenge engine                                                                          |
| **🌓 Dark Mode**              | Dark palette and theme provider in place; only the Profile screen follows it so far                                                                                              |
| **📱 Cross-Platform**         | iOS, Android, and Web (PWA) from a single codebase                                                                                                                               |
| **🎯 Adaptive Difficulty**    | Struggling → only easy challenges. Experienced → hard challenges unlocked                                                                                                        |
| **🔔 Reminders**              | On-device daily reminder + Wednesday mid-week nudge (iOS and Android)                                                                                                            |
| **💾 Offline-First**          | Zustand persists to AsyncStorage. Demo mode works without any backend                                                                                                            |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    React Native (Expo SDK 54)               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐ │
│  │ Screens  │  │Components│  │  Hooks   │  │  Zustand   │ │
│  │ (14)     │  │ (14)     │  │ (5)      │  │ Store (1)  │ │
│  └────┬─────┘  └──────────┘  └──────────┘  └─────┬──────┘ │
│       │                                            │       │
│  ┌────▼────────────────────────────────────────────▼──────┐ │
│  │                    Services (22)                       │ │
│  │  ChallengeEngine  │  ChallengeService  │  StreakService│ │
│  │  AuthService      │  AIService         │  FriendsSvc   │ │
│  │  AchievementSvc   │  Personalization   │  Insights     │ │
│  └────┬────────────────────────────────────────────┬──────┘ │
│       │                                            │       │
└───────┼────────────────────────────────────────────┼───────┘
        │ Firebase SDK (Auth + Firestore)            │ Demo Mode
        ▼                                            ▼
┌─────────────────┐                    ┌──────────────────────┐
│   Firebase      │                    │  AsyncStorage (local)│
│  Auth/Firestore │                    │  + Zustand Persist   │
└────────┬────────┘                    └──────────────────────┘
         │
    ┌────▼────┐
     │  BFF    │  ← free Cloudflare Worker (ADR 004, designed not deployed)
     │(AI Proxy)│    Cloud Functions BFF code exists but needs Blaze
    └─────────┘
```

### Key Architecture Decisions

- **[Why Zustand over Redux](docs/adr/001-why-zustand-over-redux.md):** 2KB vs 12KB, built-in persist middleware, seamless TypeScript inference
- **[Weighted Pool Algorithm](docs/adr/002-weighted-pool-challenge-selection.md):** Deterministic seed + preference weighting + anti-repeat window
- **[Grace Day Streak System](docs/adr/003-grace-day-streak-system.md):** One missed day forgiven per streak; a second one resets it
- **[No Client-Side AI Secret](docs/adr/004-bff-pattern-for-ai.md):** the app ships curated local replies only; the no-card free server proxy path is documented but not deployed

---

## Tech Stack & Rationale

| Layer            | Choice                            | Why                                                                                                                    |
| ---------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Framework**    | React Native + Expo SDK 54        | Cross-platform from one codebase. Expo's managed workflow removes native build pain                                    |
| **Language**     | TypeScript (strict)               | Catches null/undefined bugs at compile time. Non-negotiable for production                                             |
| **State**        | Zustand v5                        | Minimal boilerplate, built-in persist, selective subscriptions via `useShallow`                                        |
| **Navigation**   | React Navigation v7               | Industry standard for RN. Native stack + bottom tabs + modal presentations                                             |
| **Backend**      | Firebase Auth + Firestore         | Zero-ops backend. Firestore real-time sync + security rules = instant API                                              |
| **AI**           | Curated local replies             | Free, private and deterministic; live model access needs a no-card server proxy                                        |
| **Testing**      | Jest + ts-jest + Playwright       | Unit, Firestore rules emulator, axe and demo-journey E2E checks                                                        |
| **CI/CD**        | GitHub Actions + Firebase Hosting | Typecheck, unit, rules, date and E2E tests run on every PR and push; web and rules deploy only after CI passes on main |
| **Code Quality** | ESLint + Prettier + Husky         | Enforced on every commit. `eslint --fix` + `prettier --write` in pre-commit hook                                       |

---

## Getting Started

### Quick Start (Local Demo Mode)

```bash
git clone https://github.com/CarolienConradie/tiny-wins.git
cd tiny-wins
npm install --legacy-peer-deps
npx expo start --clear
```

Scan the QR code with Expo Go, then sign in with `demo@example.com` / `password`. No Firebase setup needed. For the credential-free browser demo locally, run `EXPO_PUBLIC_DEMO=true npm run web -- --clear` and open the printed URL.

### Full Setup (with Firebase)

```bash
cp .env.example .env
# Fill in your Firebase project values. No AI key belongs in this file.
npx expo start --clear
```

Real accounts also need **Email/Password** enabled under Firebase console → Authentication. Real-device sign-up and live Firebase Email/Password have not been verified end to end — only demo mode is confirmed working.

> ℹ️ AI features use curated local replies and need no key. A live model requires
> the free, no-card server proxy in
> [ADR 004](docs/adr/004-bff-pattern-for-ai.md); never add a model key as an
> `EXPO_PUBLIC_*` variable.

---

## Project Structure

```
src/
├── components/       # 14 reusable UI components (Button, Card, XPBar, etc.)
├── constants/        # Colors, 125 challenges, XP levels, 15 achievements, microcopy
├── hooks/            # useAuth, useDailyState, useLanguage, useReflectionFlow, useTomorrowPreview
├── navigation/       # Root → Auth → App (tabs + stack)
├── screens/          # 14 screens (Home, Progress, Profile, Coach, Friends, etc.)
├── services/         # 22 services (engine, auth, streak, AI, friends, progress, etc.)
├── store/            # One persisted Zustand store + 4 domain hooks (auth, challenge, chapter, coach)
├── theme/            # Dark mode context provider
├── types/            # Shared TypeScript types
└── utils/            # Date helpers, dialogs, file sharing, retry wrapper, haptics

functions/            # Firebase Cloud Functions — AI proxy + reminders (written, not deployed; Blaze required; ADR 004 documents a free Worker path instead)
docs/adr/             # Architecture Decision Records

.github/workflows/    # CI and deploy workflows
```

---

## Progress integrity

- Completion facts live in append-only-by-convention `challengeHistory` docs keyed `{uid}_{YYYY-MM-DD}`; the client cannot edit them afterwards.
- Security rules validate owner, date, id, field shape and point caps, and reject client writes to `users.totalCompleted` and `users.totalPoints`.
- Personal win and XP totals are derived from history and streak with `summarizeProgress`, badge XP included; a friend's wins come from their streak record, because their history is private.
- Account deletion removes the user document, history and everything else in one batch, then the sign-in account; deleting history alone is denied. It needs a sign-in from the last few minutes, which is checked before anything is deleted.
- This is casual-cheat resistance, not server-side anti-cheat: a trusted scoring backend would require a paid or permission-gated deployment.
- The rules tests run in both CI and the Firestore-rules deploy job before `firebase deploy` can execute.

---

## Evidence-first insights

- Every insight carries a concrete `evidence` string (counts, time windows, streaks) shown under the claim in Progress and on the Home insight chip.
- All qualifying insights are returned; no silent first-three truncation hides the supporting data.
- `generateInsights` accepts an injectable clock, so recent-window claims are deterministic in tests and do not depend on the machine's current date.
- Insight wording stays descriptive: it reports what the history contains instead of claiming a model inferred a cause.

---

## Scripts

| Command                   | Description                               |
| ------------------------- | ----------------------------------------- |
| `npm start`               | Start Expo dev server                     |
| `npm test`                | Run unit tests (Jest)                     |
| `npm run test:coverage`   | Run tests with coverage report            |
| `npm run test:rules`      | Run Firestore rules tests in the emulator |
| `npm run test:tz`         | Run local-date tests                      |
| `npm run test:e2e`        | Run Playwright axe, journey and PWA tests |
| `npm run lint`            | ESLint check                              |
| `npm run typecheck`       | `tsc --noEmit`                            |
| `npm run format`          | Prettier format all files                 |
| `npm run build:web`       | Export web build for hosting              |
| `npm run build:demo`      | Export read-only public demo web build    |
| `npm run test:rules:demo` | Run deny-all demo rules tests             |
| `npm run test:e2e:demo`   | Run public-demo browser tests             |
| `npm run prepare`         | Install Husky git hooks                   |

---

## Testing Strategy

- **244 unit tests** across 32 suites, plus **28 Firestore rules tests** run separately via `npm run test:rules`. `accountJourney.rules.test.ts` runs the app's own modules against the real rules, so a rule that blocks the app fails the build
- **Coverage (all-files scope): 38.91% statements, 26.31% branches, 33.57% functions, 37.73% lines**
- **Key test areas:** challenge engine (weighted pool, anti-repeat, deterministic seed, difficulty tiers), streak service (grace days, milestones, timezone-safe local dates), achievement service (condition checking), transactional challenge completion, derived progress totals, deterministic evidence-backed insights, auth flows, security guards, friend operations, demo mode data generation, onboarding completion, local demo achievement unlocks and public-demo mutation guards
- **E2E:** 6 Playwright tests on Chromium — axe checks across Login, Home, Daily Challenge, Completed Challenge, Profile and Coach; a seeded demo journey from onboarding through streak and achievement unlocks; a PWA manifest/service-worker smoke check; data export and sign-out from Profile; the grace day, used once and then gone; and a public-demo check for auto-entry, hidden write controls and no external requests. Full offline boot is not exercised because the service worker intentionally skips localhost; run the hosted build with network off for that check. Run `npm run test:e2e` and `npm run test:e2e:demo` (CI installs Chromium automatically)
- **CI cost controls:** npm and Playwright browser caches, Chromium-only E2E, 7-day failure artifacts and `cancel-in-progress` on repeated pushes
- **Pre-commit:** lint-staged runs eslint --fix + prettier --write; `tsc --noEmit` runs in CI
- **Rules gate:** CI and the rules deploy job both run `npm run test:rules` before any rules deployment

---

## Performance

- Zustand selective subscriptions (`useShallow`) prevent unnecessary re-renders
- Deterministic challenge selection requires zero API calls for assignment
- Shared splash timing constants keep the startup animation at ~900ms instead of 2.5s

---

## License

MIT — see [LICENSE](LICENSE).
