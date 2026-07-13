# ADR 001: Why Zustand Over Redux

**Status:** Accepted  
**Date:** 2026-07-13  
**Context:** TinyWins needed client-side state management for auth, challenges, streaks, and UI state.

**Decision:** Use Zustand instead of Redux or React Context.

**Rationale:**
- TinyWins has 4 distinct state domains (auth, challenge, chapter, coach). Zustand's multi-store pattern keeps them decoupled without the ceremony of Redux slices.
- Zustand's `persist` middleware with AsyncStorage provides offline persistence with 3 lines of config. Redux requires `redux-persist` + manual rehydration logic.
- Bundle size: Zustand is ~2KB gzipped vs Redux Toolkit's ~12KB. For a mobile app, every KB matters.
- TypeScript inference is seamless — no `createSlice` boilerplate, no action type constants.
- The `shallow` selector prevents unnecessary re-renders without `useSelector` equality functions.

**Tradeoffs:**
- Zustand has fewer community middlewares than Redux. We'd need to write custom middleware for some advanced patterns.
- For a larger team, Redux's strict patterns are more scalable. For a solo/indie project, Zustand's simplicity wins.
