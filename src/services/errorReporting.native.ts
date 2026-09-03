import * as Sentry from '@sentry/react-native';

/**
 * Opt-in runtime error reporting.
 *
 * No-op when EXPO_PUBLIC_SENTRY_DSN is unset — safe to leave in place for
 * local dev, demo builds, or self-hosters who don't want telemetry. When the
 * DSN is present the SDK captures unhandled JS errors, rejections, and
 * anything ErrorBoundary hands us via captureError().
 */

const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;
const ENV = process.env.EXPO_PUBLIC_SENTRY_ENV ?? 'production';

let initialized = false;

export const initErrorReporting = (): void => {
  if (initialized || !DSN) return;
  Sentry.init({
    dsn: DSN,
    environment: ENV,
    // Keep it conservative — start with error reporting only, no perf traces.
    tracesSampleRate: 0,
    // Web/native both benefit; on web this becomes the JS SDK.
    enableAutoSessionTracking: true,
  });
  initialized = true;
};

/** Report an error to Sentry (safe to call even when reporting is disabled). */
export const captureError = (error: unknown, context?: Record<string, unknown>): void => {
  if (!DSN) return;
  if (context) Sentry.setContext('extra', context);
  Sentry.captureException(error);
};

/** Attach the current user's identity so errors are grouped per-user. */
export const identifyUser = (user: { uid: string; email?: string } | null): void => {
  if (!DSN) return;
  Sentry.setUser(user ? { id: user.uid, email: user.email } : null);
};
