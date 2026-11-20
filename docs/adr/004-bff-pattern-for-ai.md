# ADR 004: No Client-Side AI Secret; Free Server-Side Proxy Path

**Status:** Accepted  
**Date:** 2026-07-13 (revised 2026-11-20)  
**Context:** Any `EXPO_PUBLIC_*` value is embedded in the web and native bundles. A Claude key in the client can be extracted from shipped code, and the Firebase Functions BFF needs a Blaze plan, which is off the table for this project.

**Decision:** The app ships without an AI secret. `src/services/aiService.ts` contains only curated local responses, so builds are free and no key can leak. The level-up path for live AI is a no-card server-side proxy: a Cloudflare Worker with the provider key stored as a Worker secret, calling a free-tier model, with the app using a short-lived proxy endpoint that is not a secret.

**Current state:**

- Client: local curated responses only. No key, no direct model endpoint, no browser-access header.
- Server proxy: designed, not deployed. No cloud settings are changed by this decision.

**Free architecture:**

```
Client → Cloudflare Worker (free, no card) → free-tier model API
          key in Worker secret, never in the app bundle
          per-user daily quota stored in a free KV namespace
```

**Security:**

- No secret exists in `EXPO_PUBLIC_*` or in client source.
- The proxy validates the Firebase ID token and enforces a per-user daily request quota.
- If the proxy is unavailable or the quota is exhausted, the app falls back to the same curated responses.

**Why not alternatives:**

- Firebase Cloud Functions: ties the app to Blaze billing, so it is rejected on cost grounds.
- Anthropic SDK in the client: still needs a client-visible key and cannot run under Metro without native shims.
- Rotating the key: does not fix the exposure, only changes which key is exposed.

**Tradeoffs:**

- Live AI quality is lower on a free-tier model than Claude; the curated local copy remains deterministic and private.
- A Worker is a second deploy target, so it is not part of this repository until explicitly approved and deployed.
- Free-tier model quotas and Worker limits apply; the app must remain useful without them.
