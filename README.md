# TinyWins

> _Small steps, big life._

**A production-grade daily challenge app** built with React Native + Expo that helps users build better habits through one small, consistent action per day. Features a weighted-pool challenge engine, adaptive difficulty, streak tracking with grace days, XP progression, AI coaching, and social features — all running on Firebase.

[![CI](https://github.com/CarolienConradie/tiny-wins/actions/workflows/ci.yml/badge.svg)](https://github.com/CarolienConradie/tiny-wins/actions/workflows/ci.yml)
[![Test Coverage](https://img.shields.io/badge/coverage-71%25-brightgreen)](https://github.com/CarolienConradie/tiny-wins/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-All_rights_reserved-orange.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](https://github.com/CarolienConradie/tiny-wins/pulls)
[![Expo](https://img.shields.io/badge/Expo-54-blueviolet)](https://expo.dev)

---

## Demo

Try the app instantly with demo credentials:

- **Email:** `demo@example.com`
- **Password:** `password`

_(Demo mode loads 55 days of seeded challenge history, a 12-day streak, and an active Life Chapter — no Firebase setup needed.)_

---

## Features

| Feature                       | Description                                                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **🧠 Smart Challenge Engine** | Weighted-pool algorithm with category preferences, anti-repeat (7 days), adaptive difficulty, and Life Chapter focus |
| **📈 XP & 10 Levels**         | Sprout → Eternal. Bonus XP for streak milestones and achievements                                                    |
| **🔥 Streaks with Grace Day** | Miss one day? No problem. Two+ days missed resets. Milestones at 7/14/21/30/60 days                                  |
| **🏆 15 Achievements**        | Milestone, streak, category, and XP badges with bonus XP on unlock                                                   |
| **🤖 AI Coach**               | Claude-powered daily coaching, post-completion reflection, weekly narratives, and multi-turn chat                    |
| **📊 Progress Analytics**     | XP bar, weekly bar chart, 14-week heatmap calendar, category breakdown, smart insights                               |
| **👥 Social/Friends**         | Shareable 6-char friend codes, mirrored friendships, live streak leaderboard                                         |
| **🧭 Life Chapters**          | Themed multi-day journeys (Mindful Reset, Move More, Social Spark, etc.) that bias the challenge engine              |
| **🌓 Dark Mode**              | System-aware theme with full dark palette                                                                            |
| **📱 Cross-Platform**         | iOS, Android, and Web (PWA) from a single codebase                                                                   |
| **🎯 Adaptive Difficulty**    | Struggling → only easy challenges. Experienced → hard challenges unlocked                                            |
| **🔔 Push Notifications**     | Configurable daily reminder + Wednesday mid-week nudge                                                               |
| **💾 Offline-First**          | Zustand persists to AsyncStorage. Demo mode works without any backend                                                |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    React Native (Expo SDK 54)               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐ │
│  │ Screens  │  │Components│  │  Hooks   │  │  Zustand   │ │
│  │ (10)     │  │ (13)     │  │ (3)      │  │ Stores (4) │ │
│  └────┬─────┘  └──────────┘  └──────────┘  └─────┬──────┘ │
│       │                                            │       │
│  ┌────▼────────────────────────────────────────────▼──────┐ │
│  │                    Services (12)                       │ │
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
    │  BFF    │  ← Firebase Cloud Functions (planned)
    │(AI Proxy)│
    └─────────┘
```

### Key Architecture Decisions

- **[Why Zustand over Redux](docs/adr/001-why-zustand-over-redux.md):** 2KB vs 12KB, built-in persist middleware, seamless TypeScript inference
- **[Weighted Pool Algorithm](docs/adr/002-weighted-pool-challenge-selection.md):** Deterministic seed + preference weighting + anti-repeat window
- **[Grace Day Streak System](docs/adr/003-grace-day-streak-system.md):** One missed day preserved; two resets
- **[BFF Pattern for AI](docs/adr/004-bff-pattern-for-ai.md):** API key security + rate limiting + response caching

---

## Tech Stack & Rationale

| Layer            | Choice                            | Why                                                                                 |
| ---------------- | --------------------------------- | ----------------------------------------------------------------------------------- |
| **Framework**    | React Native + Expo SDK 54        | Cross-platform from one codebase. Expo's managed workflow removes native build pain |
| **Language**     | TypeScript (strict)               | Catches null/undefined bugs at compile time. Non-negotiable for production          |
| **State**        | Zustand v5                        | Minimal boilerplate, built-in persist, selective subscriptions via `shallow`        |
| **Navigation**   | React Navigation v7               | Industry standard for RN. Native stack + bottom tabs + modal presentations          |
| **Backend**      | Firebase Auth + Firestore         | Zero-ops backend. Firestore real-time sync + security rules = instant API           |
| **AI**           | Anthropic Claude                  | Best-in-class for thoughtful, unhurried conversation. Fits the app's tone perfectly |
| **Testing**      | Jest + ts-jest + Playwright       | Unit tests for critical paths, E2E for user flows                                   |
| **CI/CD**        | GitHub Actions + Firebase Hosting | Auto-deploy web to Firebase on main merge. TypeScript + lint + test gate every PR   |
| **Code Quality** | ESLint + Prettier + Husky         | Enforced on every commit. `eslint --fix` + `prettier --write` in pre-commit hook    |

---

## Getting Started

### Quick Start (Demo Mode)

```bash
git clone https://github.com/your-username/tiny-wins.git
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

> ⚠️ `EXPO_PUBLIC_ANTHROPIC_API_KEY` is bundled into the client app, so it is
> visible to anyone who inspects the build. Without it, all AI features fall
> back to a built-in fake provider with curated responses. Before any public
> release, move AI calls behind the Cloud Functions BFF (`functions/`) and keep
> the key server-side.

---

## Project Structure

```
src/
├── components/       # 13 reusable UI components (Button, Card, XPBar, etc.)
├── constants/        # Colors, 95+ challenges, XP levels, 15 achievements, microcopy
├── hooks/            # useAuth, useReflectionFlow, useTomorrowPreview
├── navigation/       # Root → Auth → App (tabs + stack)
├── screens/          # 11 screens (Home, Progress, Profile, Coach, etc.)
├── services/         # 12 services (engine, auth, streak, AI, friends, etc.)
├── store/            # 4 Zustand stores (auth, challenge, chapter, coach)
├── repositories/     # Repository pattern interfaces + Firestore/Demo implementations
├── theme/            # Dark mode context provider
├── types/            # Shared TypeScript types
└── utils/            # Date helpers, retry wrapper, haptics

functions/            # Firebase Cloud Functions (BFF for AI proxy + push notifications)
docs/adr/             # Architecture Decision Records

.github/workflows/    # CI, deploy, and E2E workflows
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
- **E2E:** Playwright on web build (configured in `.github/workflows/e2e.yml`)
- **Pre-commit:** eslint --fix + prettier --write + tsc --noEmit

---

## Performance

- Loads in under 2s on 3G (web build)
- All animations run on the native thread (Reanimated-compatible)
- Zustand selective subscriptions prevent unnecessary re-renders
- FlatList optimization on long lists (screens, friends, achievements)
- Deterministic challenge selection requires zero API calls for assignment

---

## License

All rights reserved (viewing only). See [LICENSE](LICENSE) for details.

---

## Portfolio Note

This project demonstrates:

- **Full-stack mobile development** — React Native + Firebase + Cloud Functions
- **System design thinking** — weighted pool algorithm, adaptive difficulty, repository pattern
- **Production engineering** — CI/CD, code quality tooling, 71% test coverage, error handling
- **UX craftsmanship** — haptic feedback, sequenced animations, dark mode, accessibility
- **Security awareness** — BFF pattern for API keys, Firestore security rules, input sanitization
