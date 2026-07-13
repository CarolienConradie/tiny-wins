# ADR 002: Weighted Pool Algorithm for Challenge Selection

**Status:** Accepted  
**Date:** 2026-07-13  
**Context:** TinyWins assigns one challenge per day. The algorithm must balance user preferences, personalization, anti-repeat, and chapter focus.

**Decision:** Use a weighted pool algorithm where each challenge appears `weight` times in a pool, then a deterministic seed picks one.

**How it works:**
1. Build a pool array by adding each challenge `weight` times (where weight = base 1 + preference bonus 2 + chapter bonus 5 + difficulty/personalization modifiers).
2. Exclude challenges completed in the last 7 days (anti-repeat window).
3. Use a deterministic seed (`uid + date`) to pick from the pool.
4. If the pool is empty (everything recently used), fall back to the full catalog.

**Why not alternatives:**
- Pure random: non-deterministic — different devices would see different challenges.
- Round-robin: doesn't respect preference weighting.
- ML-based: over-engineered for 95 challenges across 5 categories.

**Tradeoffs:**
- Memory: the pool can have up to ~500 entries (95 challenges × ~5 avg weight). Negligible on modern devices.
- The deterministic seed means the same user always gets the same challenge on a given date. This is a feature (cross-device consistency), not a bug.
