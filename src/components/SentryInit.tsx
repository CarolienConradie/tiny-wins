/**
 * Sentry crash reporting configuration.
 *
 * This is a placeholder for @sentry/react-native integration.
 * To activate: uncomment the init() call, install @sentry/react-native,
 * and set EXPO_PUBLIC_SENTRY_DSN in your environment.
 *
 * In App.tsx, import and call initializeSentry() before any other code.
 */
import { isFirebaseConfigured } from '../services/demoMode';

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

export const initializeSentry = (): void => {
  if (!SENTRY_DSN) {
    if (__DEV__) {
      console.log('[Sentry] DSN not configured — skipping initialization');
    }
    return;
  }

  // Sentry would be initialized here with:
  // Sentry.init({
  //   dsn: SENTRY_DSN,
  //   environment: __DEV__ ? 'development' : 'production',
  //   tracesSampleRate: __DEV__ ? 1.0 : 0.2,
  //   beforeSend(event) {
  //     if (!isFirebaseConfigured()) return null;
  //     return event;
  //   },
  // });
};

export const captureError = (error: unknown, context?: Record<string, unknown>): void => {
  if (!SENTRY_DSN) {
    if (__DEV__) console.warn('[Sentry] Error (not sent):', error, context);
    return;
  }
  // Sentry.captureException(error, { extra: context });
};
