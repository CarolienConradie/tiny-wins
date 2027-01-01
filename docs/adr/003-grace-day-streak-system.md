# ADR 003: Grace Day System for Streaks

**Status:** Accepted  
**Date:** 2026-07-13  
**Context:** Streaks are a core retention mechanic. Harsh streak rules (reset on first miss) cause user frustration. Too lenient and streaks lose meaning.

**Decision:** One "grace day" per streak. Missing one day preserves the streak with a `graceDayActive` flag. Missing two consecutive days, or any second day, resets the streak to 1.

**Rules:**

- Last completed == today → idempotent, no change
- Last completed == yesterday → streak extends normally
- Last completed == 2 days ago, grace day unused → grace day consumed, streak extends, `graceDayActive = true` until the streak ends
- Last completed == 2 days ago, grace day already used → streak resets to 1
- Last completed < 2 days ago → streak resets to 1

**Why one grace day:**

- Life happens. A single missed day shouldn't erase 30 days of consistency.
- Two missed days signals a genuine break in habit. Time to rebuild.
- The grace day is invisible to the user until they check — no "use a freeze item" friction.
- In the future, users could earn additional freeze items via achievements.

**Tradeoffs:**

- A single grace day is simpler to implement than "N freezes per month" but less flexible.
- The `graceDayActive` flag adds a small complexity to the UI (showing "at risk" state).
