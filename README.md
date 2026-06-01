# TinyWins 🌱

> *Small steps, big life.*

A daily challenge app that helps you build a better life through small, consistent actions. One meaningful challenge a day — that's all it takes.

---

## Features

- **Daily challenge engine** — personalised challenge assigned each day, never repeated within 7 days
- **Adaptive difficulty** — challenge complexity adjusts to your recent consistency
- **XP & levels** — 10 progression levels from Sprout to Eternal
- **Streaks & grace days** — consecutive day tracking with a one-day grace window
- **15 achievements** — milestone, streak, category, and XP badges
- **Smart insights** — pattern-based messages: "Morning challenges are your power window"
- **Push notifications** — configurable daily reminders (requires a dev build)
- **Progress screen** — weekly bar chart, category consistency, achievements, history

---

## Tech stack

| Layer | Library |
|---|---|
| Framework | React Native + Expo SDK 54 |
| Language | TypeScript |
| Navigation | React Navigation v7 |
| State | Zustand |
| Backend | Firebase (Auth + Firestore) |
| Notifications | expo-notifications |

---

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/your-username/tinywins.git
cd tinywins
npm install --legacy-peer-deps
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

Fill in your Firebase project values in `.env`:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=your-api-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
EXPO_PUBLIC_FIREBASE_APP_ID=your-app-id
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=your-measurement-id
```

Get these values from [console.firebase.google.com](https://console.firebase.google.com) → your project → Project settings → Your apps.

### 3. Set up Firebase

In your Firebase project, enable:

- **Authentication** → Sign-in method → **Email/Password** (and optionally **Anonymous**)
- **Firestore Database** → create a database in production mode

Recommended Firestore security rules:

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### 4. Run

```bash
npx expo start --clear
```

Scan the QR code with **Expo Go** (SDK 54) on your device.

---

## Project structure

```
src/
├── components/        # Reusable UI components
├── constants/         # Colors, challenges, XP levels, achievements, microcopy
├── hooks/             # useAuth listener
├── navigation/        # Stack + tab navigators
├── screens/           # All app screens
├── services/          # Firebase, challenge engine, streak, XP, notifications
├── store/             # Zustand stores (auth, challenge)
├── types/             # Shared TypeScript types
└── utils/             # Date helpers
```

---

## Environment variables

All Firebase credentials are stored in `.env` and accessed via `process.env.EXPO_PUBLIC_*`.  
The `.env` file is git-ignored. Never commit real credentials.

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Firebase Web API key |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Firestore project ID |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Storage bucket URL |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | FCM sender ID |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | Firebase App ID |
| `EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID` | Analytics measurement ID |

---

## Push notifications

Push notifications are implemented via `expo-notifications` but **do not work in Expo Go** (removed in SDK 53). To test notifications, create a development build:

```bash
npx eas build --profile development --platform ios
```

In-app notification scheduling (daily reminder time, enable/disable) is available in the Profile tab.

---

## Scripts

| Command | Description |
|---|---|
| `npx expo start` | Start Metro bundler |
| `npx expo start --clear` | Start with cleared cache |
| `npx expo start --ios` | Open in iOS Simulator |
| `npx expo start --android` | Open in Android Emulator |

---

## License

MIT
