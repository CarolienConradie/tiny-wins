/**
 * Shared type surface for platform-specific errorReporting implementations.
 *
 * Metro picks the runtime file based on platform:
 *   • errorReporting.web.ts    → @sentry/browser (~40 kB gzipped)
 *   • errorReporting.native.ts → @sentry/react-native (native crash reports)
 *
 * TypeScript resolves imports to this ambient declaration so callers stay
 * platform-agnostic — `import { captureError } from './errorReporting'` works
 * on both without conditional import logic at the call site.
 */
export function initErrorReporting(): void;
export function captureError(error: unknown, context?: Record<string, unknown>): void;
export function identifyUser(user: { uid: string; email?: string } | null): void;
