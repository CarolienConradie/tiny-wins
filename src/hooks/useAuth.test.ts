// Jest can't resolve the bare `errorReporting` import — it only exists as
// platform variants (.web.ts / .native.ts). Stub it so useAuth loads cleanly.
jest.mock(
  '../services/errorReporting',
  () => ({
    initErrorReporting: () => undefined,
    captureError: () => undefined,
    identifyUser: () => undefined,
  }),
  { virtual: true },
);

// Mock demoMode so we can drive both isFirebaseConfigured branches from tests.
jest.mock('../services/demoMode', () => {
  const actual = jest.requireActual('../services/demoMode');
  return { ...actual, isFirebaseConfigured: jest.fn() };
});

// Order matters — mocks must be declared before importing the module under
// test, and the module has to be imported AFTER the jest.mock calls to pick
// up the mocked versions.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { shouldSkipFirebaseAuthListener } = require('./useAuth');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { DEMO_UID } = require('../services/demoMode');

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { isFirebaseConfigured } = require('../services/demoMode');

describe('shouldSkipFirebaseAuthListener', () => {
  afterEach(() => jest.resetAllMocks());

  describe('when Firebase is not configured', () => {
    beforeEach(() => (isFirebaseConfigured as jest.Mock).mockReturnValue(false));

    it('skips regardless of persisted uid', () => {
      expect(shouldSkipFirebaseAuthListener(undefined)).toBe(true);
      expect(shouldSkipFirebaseAuthListener('real-uid-abc')).toBe(true);
      expect(shouldSkipFirebaseAuthListener(DEMO_UID)).toBe(true);
    });
  });

  describe('when Firebase is configured', () => {
    beforeEach(() => (isFirebaseConfigured as jest.Mock).mockReturnValue(true));

    it('subscribes for a real signed-in user', () => {
      expect(shouldSkipFirebaseAuthListener('real-user-xyz')).toBe(false);
    });

    it('subscribes when no persisted user (fresh open)', () => {
      expect(shouldSkipFirebaseAuthListener(undefined)).toBe(false);
    });

    // ── The regression this whole extraction exists to protect ─────────────
    // Firebase Auth's first `onAuthStateChanged` fires with `null` on cold-
    // boot, which used to call setUser(null) and wipe the persisted demo
    // session on every reload. Skipping the listener when the store already
    // holds the demo uid preserves the session.
    it('SKIPS the listener when the demo user is already rehydrated', () => {
      expect(shouldSkipFirebaseAuthListener(DEMO_UID)).toBe(true);
    });
  });
});
