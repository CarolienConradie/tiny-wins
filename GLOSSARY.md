# Glossary

- **Win / completion**: one finished daily challenge. At most one per user per local day.
- **Completion plan**: everything that follows from a win (history entry, streak, achievements and award), worked out by `planCompletion` before anything is saved. The screen and the Firestore transaction use the same plan.
- **Daily state**: what Home needs for today: history, streak and today's challenge. `refreshDailyState` loads it and keeps the last known values when a request fails.
- **Assignment**: the challenge picked for a user on one date, stored in `dailyChallenges`.
- **Current streak**: the streak as of today. Zero once it has lapsed, whatever the stored record says.
- **Grace day**: the one missed day a streak forgives (ADR 003). Once used, the next missed day ends the streak. Stored as `graceDayActive`.
- **Local session**: a session with no server behind it: the demo user, or a build without Firebase config.
- **Public demo**: the hosted, read-only local session.
- **XP total**: XP from wins, streak milestones and badges, worked out by `summarizeProgress` and never stored. Chapters give no XP.
