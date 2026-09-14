# TinyWins

Daily challenge app — small steps, big life: one small challenge a day picked from your recent activity, with grace-day streaks and XP levels.

[![CI](https://github.com/CarolienConradie/tiny-wins/actions/workflows/ci.yml/badge.svg)](https://github.com/CarolienConradie/tiny-wins/actions/workflows/ci.yml)
[![Deploy](https://github.com/CarolienConradie/tiny-wins/actions/workflows/deploy.yml/badge.svg)](https://github.com/CarolienConradie/tiny-wins/actions/workflows/deploy.yml)
[![License](https://img.shields.io/badge/license-All_rights_reserved-orange.svg)](LICENSE)

---

## Demo

Try the app instantly with demo credentials:

- **Email:** `demo@example.com`
- **Password:** `password`

_(Demo mode loads 55 days of seeded challenge history, a 12-day streak, and an active Life Chapter — no Firebase setup needed.)_

---

## Features

| Feature                       | Description                                                                                                                                          |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **🧠 Smart Challenge Engine** | Weighted-pool algorithm with category preferences, anti-repeat (7 days), adaptive difficulty, and Life Chapter focus                                 |
| **📈 XP & 10 Levels**         | Sprout → Eternal. Bonus XP for streak milestones and achievements                                                                                    |
| **🔥 Streaks with Grace Day** | Miss one day? No problem. Two+ days missed resets. Milestone bonuses from 3 days up to a year                                                        |
| **🏆 15 Achievements**        | Milestone, streak, category, and XP badges with bonus XP on unlock                                                                                   |
| **🤖 AI Coach**               | Claude-powered daily coaching, post-completion reflection, weekly narratives, and multi-turn chat — curated fallback replies until an API key is set |
| **📊 Progress Analytics**     | XP bar, weekly bar chart, 14-week heatmap calendar, category breakdown, smart insights                                                               |
| **👥 Social/Friends**         | Shareable 6-char friend codes, mirrored friendships, live streak leaderboard                                                                         |
| **🧭 Life Chapters**          | Themed multi-day journeys (Mindful Reset, Move More, Social Spark, etc.) that bias the challenge engine                                              |
| **🌓 Dark Mode**              | Dark palette and theme provider in place; only the Profile screen follows it so far                                                                  |
| **📱 Cross-Platform**         | iOS, Android, and Web (PWA) from a single codebase                                                                                                   |
| **🎯 Adaptive Difficulty**    | Struggling → only easy challenges. Experienced → hard challenges unlocked                                                                            |
| **🔔 Reminders**              | On-device daily reminder + Wednesday mid-week nudge (iOS and Android)                                                                                |
| **💾 Offline-First**          | Zustand persists to AsyncStorage. Demo mode works without any backend                                                                                |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    React Native (Expo SDK 54)               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐ │
│  │ Screens  │  │Components│  │  Hooks   │  │  Zustand   │ │
│  │ (15)     │  │ (16)     │  │ (4)      │  │ Store (1)  │ │
│  └────┬─────┘  └──────────┘  └──────────┘  └─────┬──────┘ │
│       │                                            │       │
│  ┌────▼────────────────────────────────────────────▼──────┐ │
│  │                    Services (19)                       │ │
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
    │  BFF    │  ← Firebase Cloud Functions (written, not deployed)
    │(AI Proxy)│
    └─────────┘
```

### Key Architecture Decisions

- **[Why Zustand over Redux](docs/adr/001-why-zustand-over-redux.md):** 2KB vs 12KB, built-in persist middleware, seamless TypeScript inference
- **[Weighted Pool Algorithm](docs/adr/002-weighted-pool-challenge-selection.md):** Deterministic seed + preference weighting + anti-repeat window
- **[Grace Day Streak System](docs/adr/003-grace-day-streak-system.md):** One missed day preserved; two resets
- **[BFF Pattern for AI](docs/adr/004-bff-pattern-for-ai.md):** API key security + rate limiting + response caching — decided, not yet wired: the app still calls Claude client-side

---

## Tech Stack & Rationale

| Layer            | Choice                            | Why                                                                                     |
| ---------------- | --------------------------------- | --------------------------------------------------------------------------------------- |
| **Framework**    | React Native + Expo SDK 54        | Cross-platform from one codebase. Expo's managed workflow removes native build pain     |
| **Language**     | TypeScript (strict)               | Catches null/undefined bugs at compile time. Non-negotiable for production              |
| **State**        | Zustand v5                        | Minimal boilerplate, built-in persist, selective subscriptions via `shallow`            |
| **Navigation**   | React Navigation v7               | Industry standard for RN. Native stack + bottom tabs + modal presentations              |
| **Backend**      | Firebase Auth + Firestore         | Zero-ops backend. Firestore real-time sync + security rules = instant API               |
| **AI**           | Anthropic Claude                  | Best-in-class for thoughtful, unhurried conversation. Fits the app's tone perfectly     |
| **Testing**      | Jest + ts-jest                    | Unit tests for the critical paths; no end-to-end suite yet                              |
| **CI/CD**        | GitHub Actions + Firebase Hosting | Auto-deploy web to Firebase on every push to main. Typecheck + unit tests gate every PR |
| **Code Quality** | ESLint + Prettier + Husky         | Enforced on every commit. `eslint --fix` + `prettier --write` in pre-commit hook        |

---

## Getting Started

### Quick Start (Demo Mode)

```bash
git clone https://github.com/CarolienConradie/tiny-wins.git
cd tiny-wins
npm install --legacy-peer-deps
npx expo start --clear
```

Scan the QR code with Expo Go, then sign in with `demo@example.com` / `password`. No Firebase setup needed.

### Full Setup (with Firebase)

```bash
cp .env.example .env
# Fill in your Firebase project values (and, for real AI coaching, EXPO_PUBLIC_ANTHROPIC_API_KEY)
npx expo start --clear
```

Real accounts also need **Email/Password** enabled under Firebase console → Authentication.

> ⚠️ `EXPO_PUBLIC_ANTHROPIC_API_KEY` is bundled into the client app, so it is
> visible to anyone who inspects the build. Without it, all AI features fall
> back to a built-in fake provider with curated responses. Before any public
> release, move AI calls behind the Cloud Functions BFF (`functions/`) and keep
> the key server-side.

---

## Project Structure

```
src/
├── components/       # 16 reusable UI components (Button, Card, XPBar, etc.)
├── constants/        # Colors, 125 challenges, XP levels, 15 achievements, microcopy
├── hooks/            # useAuth, useLanguage, useReflectionFlow, useTomorrowPreview
├── navigation/       # Root → Auth → App (tabs + stack)
├── screens/          # 15 screens (Home, Progress, Profile, Coach, Friends, etc.)
├── services/         # 19 services (engine, auth, streak, AI, friends, etc.)
├── store/            # One persisted Zustand store + 4 domain hooks (auth, challenge, chapter, coach)
├── repositories/     # Repository pattern interfaces + Firestore/Demo implementations
├── theme/            # Dark mode context provider
├── types/            # Shared TypeScript types
└── utils/            # Date helpers, retry wrapper, haptics

functions/            # Firebase Cloud Functions — AI proxy + scheduled push reminders (written, not deployed)
docs/adr/             # Architecture Decision Records

.github/workflows/    # CI and deploy workflows
```

---

## Scripts

| Command                 | Description                    |
| ----------------------- | ------------------------------ |
| `npm start`             | Start Expo dev server          |
| `npm test`              | Run unit tests (Jest)          |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run lint`          | ESLint check                   |
| `npm run typecheck`     | `tsc --noEmit`                 |
| `npm run format`        | Prettier format all files      |
| `npm run build:web`     | Export web build for hosting   |
| `npm run prepare`       | Install Husky git hooks        |

---

## Testing Strategy

- **120 unit tests** across 15 test suites
- **71% line coverage** on critical services
- **Key test areas:** challenge engine (weighted pool, anti-repeat, deterministic seed), streak service (grace days, milestones), achievement service (condition checking), auth flows, friend operations, demo mode data generation
- **E2E:** none yet — `playwright` is installed, but there are no specs, so no workflow runs it
- **Pre-commit:** lint-staged runs eslint --fix + prettier --write; `tsc --noEmit` runs in CI

---

## Performance

- Zustand selective subscriptions (`useShallow`) prevent unnecessary re-renders
- Deterministic challenge selection requires zero API calls for assignment

---

## License

All rights reserved (viewing only). See [LICENSE](LICENSE) for details.
