/**
 * Web build of runtime error reporting.
 *
 * Uses a dynamic import so @sentry/browser is only loaded (and its default
 * global instrumentation only installed) when a DSN is actually present.
 * Otherwise this module has no runtime cost and no side effects.
 *
 * The native build imports the RN version via the .native.ts variant of this
 * file — Metro picks the right one per platform.
 */

const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;
const ENV = process.env.EXPO_PUBLIC_SENTRY_ENV ?? 'production';

let sentryModule: typeof import('@sentry/browser') | null = null;

export const initErrorReporting = (): void => {
  if (!DSN || sentryModule) return;
  import('@sentry/browser')
    .then((Sentry) => {
      sentryModule = Sentry;
      Sentry.init({
        dsn: DSN,
        environment: ENV,
        tracesSampleRate: 0,
      });
    })
    .catch(() => {});
};

export const captureError = (error: unknown, context?: Record<string, unknown>): void => {
  if (!sentryModule) return;
  if (context) sentryModule.setContext('extra', context);
  sentryModule.captureException(error);
};

export const identifyUser = (user: { uid: string; email?: string } | null): void => {
  if (!sentryModule) return;
  sentryModule.setUser(user ? { id: user.uid, email: user.email } : null);
};
