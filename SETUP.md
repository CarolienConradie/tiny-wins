# TinyWins — Setup & Run

Everything you need to run the app (iOS, Android, Web/PWA) and enable the
AI + Friends features.

---

## 1. Node 20+ (required)

Expo SDK 54's CLI needs **Node 20 or newer**. This repo is pinned via `.nvmrc`.

```sh
nvm install 20      # one-time, if not already installed
nvm use             # reads .nvmrc → switches to Node 20
node --version      # should print v20.x
```

> If you skip this and run on Node 16/18, the Expo CLI fails with
> `ReferenceError: ReadableStream is not defined`.

Install dependencies (first time, or after pulling):

```sh
npm install
```

---

## 2. Environment variables (`.env`)

`.env` is git-ignored. Firebase keys should already be filled in. To enable
real AI coaching, add your Anthropic key:

```sh
EXPO_PUBLIC_ANTHROPIC_API_KEY=sk-ant-...
```

- **Without** the Anthropic key, all AI features (daily coaching, reflection,
  weekly narrative, Coach chat) still work — they fall back to a built-in
  `FakeProvider` with curated responses. No crashes, just non-personalized text.
- The full list of expected variables is in [`.env.example`](.env.example).

> ⚠️ Security note: `EXPO_PUBLIC_*` variables are bundled into the client app,
> so the Anthropic key is visible to anyone who inspects the app. That's
> acceptable for a personal/MVP build. Before any public release, move AI calls
> behind a small server (or a Firebase Cloud Function) and keep the key there.

---

## 3. Run the app

```sh
npm run start      # Expo dev server — scan QR with Expo Go
npm run ios        # iOS simulator
npm run android    # Android emulator
npm run web        # web / PWA in the browser
```

### Build the web/PWA bundle

```sh
npm run build:web  # outputs static site to ./dist
```

`dist/` is git-ignored. Serve it with any static host (Vercel, Netlify,
Firebase Hosting). The PWA manifest, icons, and theme are in [`public/`](public/).

---

## 4. Firestore security rules (required for Friends + shared streaks)

The social layer reads friends' profiles/streaks and writes friendship edges,
so the rules in [`firestore.rules`](firestore.rules) must be deployed.

```sh
# one-time, if you don't have the CLI
npm install -g firebase-tools
firebase login

# from the project root (firebase.json points at firestore.rules)
firebase use <your-firebase-project-id>
firebase deploy --only firestore:rules
```

What the rules enforce:
- A user fully owns their own data (challenges, preferences, achievements).
- Any signed-in user can **read** another user's profile + streak (needed to
  show a friend's name, wins, and streak).
- A user can write/remove **only** the single mirrored friendship edge that
  points back at themselves — no broad write access.

---

## 5. Firestore data model (reference)

| Collection | Doc | Purpose |
|---|---|---|
| `users/{uid}` | profile | name, totals, `friendCode` |
| `users/{uid}/friends/{friendUid}` | edge | friendship (mirrored both ways) |
| `friendCodes/{CODE}` | `{ uid }` | reverse lookup, code → user |
| `streaks/{uid}` | streak | current/longest/lastCompletedDate |
| `dailyChallenges/{uid}_{date}` | assignment | today's challenge |
| `challengeHistory/{uid}_{date}` | completion | canonical win record |
| `preferences/{uid}` | prefs | category weights for the engine |
| `achievements/{uid}` | unlocks | achievement timestamps |

---

## Feature flags by credential

| Feature | Needs |
|---|---|
| Daily challenges, streaks, progress | Firebase only |
| AI coaching / reflection / weekly narrative / Coach chat | Anthropic key (else FakeProvider) |
| Life Chapters | nothing extra (local + Firebase) |
| Friends / shared streaks | Firebase **+ deployed `firestore.rules`** |
