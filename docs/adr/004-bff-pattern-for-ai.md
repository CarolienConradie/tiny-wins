# ADR 004: Backend-for-Frontend (BFF) for AI Proxy

**Status:** Proposed  
**Date:** 2026-07-13  
**Context:** The Anthropic Claude API key lives in the client bundle (process.env). Anyone can extract it from the web build or APK.

**Decision:** Route all AI requests through a Firebase Cloud Function (BFF layer).

**Architecture:**
```
Client → Firebase Function (rate-limited) → Anthropic API
         ↓
      Cache in Firestore
```

**Endpoints:**
- `/api/coach` — AI coaching chat
- `/api/reflect` — Post-completion reflection Q&A
- `/api/narrative` — Weekly narrative generation

**Security:**
- API key lives only on the server (environment variable in Cloud Functions).
- Rate limiting: 10 requests/user/day. Tracked in Firestore with a daily counter.
- Authentication: `request.auth.uid` must match the calling user.

**Why not alternatives:**
- Vercel Edge Functions: Lower cold-start latency but adds another deploy target. Firebase Cloud Functions keeps everything in one place.
- API key rotation: Helps but doesn't solve the fundamental problem of client-side secrets.
- No AI: Removes the app's most differentiated feature.

**Tradeoffs:**
- Cold starts: Cloud Functions have 1-2s cold start delays. The AI call adds 500-1500ms itself. Total latency ~3s on first call of the day.
- Cost: Cloud Functions invocations + Anthropic API usage. Estimated $0.50/month for a small user base.
- Complexity: An additional deploy target with its own CI/CD.
