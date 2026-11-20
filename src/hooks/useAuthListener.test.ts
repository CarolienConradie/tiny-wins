jest.mock('react', () => ({
  useEffect: (fn: () => unknown, deps?: unknown[]) => {
    mockPending.push({ fn, deps });
  },
}));

const mockSubscribe = jest.fn(() => jest.fn());
const mockGetUserProfile = jest.fn(async () => null);
const mockSetUser = jest.fn();
const mockSetProfile = jest.fn();
const mockSetLoading = jest.fn();
const mockIdentifyUser = jest.fn();

let mockHydrated = false;
let mockUid: string | undefined;

jest.mock('../services/authService', () => ({
  subscribeToAuthState: mockSubscribe,
  getUserProfile: mockGetUserProfile,
}));

jest.mock('../store/authStore', () => ({
  useAuthStore: () => ({
    setUser: mockSetUser,
    setProfile: mockSetProfile,
    setLoading: mockSetLoading,
  }),
}));

jest.mock('../store/useAppStore', () => ({
  useAppStore: Object.assign(
    (selector: (state: { user: { uid: string } | null; _hasHydrated: boolean }) => unknown) =>
      selector({ user: mockUid ? { uid: mockUid } : null, _hasHydrated: mockHydrated }),
    {
      getState: () => ({
        user: mockUid ? { uid: mockUid } : null,
        _hasHydrated: mockHydrated,
      }),
    },
  ),
}));

jest.mock('../services/demoMode', () => ({
  isFirebaseConfigured: () => true,
  isDemoUid: (uid: string | null | undefined) => uid === 'demo-user',
}));

jest.mock('../services/errorReporting', () => ({ identifyUser: mockIdentifyUser }), {
  virtual: true,
});

type MockEffect = { fn: () => unknown; deps?: unknown[] };
let mockPending: MockEffect[] = [];
let mockPrevDeps: Array<unknown[] | undefined> = [];
let mockCleanups: Array<(() => void) | undefined> = [];

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { useAuthListener } = require('./useAuth');

function useRenderAuthListener(): void {
  mockPending = [];
  useAuthListener();

  const changed = mockPending.map((effect, index) => {
    const prev = mockPrevDeps[index];
    const depsChanged =
      !prev || !effect.deps || effect.deps.some((dep, i) => !Object.is(dep, prev[i]));
    return depsChanged ? effect : null;
  });

  changed.forEach((effect, index) => {
    if (mockCleanups[index]) mockCleanups[index]?.();
    mockCleanups[index] = effect?.fn() as (() => void) | undefined;
  });

  mockPrevDeps = mockPending.map((effect) => effect.deps);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockPending = [];
  mockPrevDeps = [];
  mockCleanups = [];
  mockHydrated = true;
  mockUid = 'demo-user';
});

describe('useAuthListener auth-mode transitions', () => {
  it('attaches the Firebase listener after a demo user signs out and signs in for real', () => {
    useRenderAuthListener();
    expect(mockSubscribe).not.toHaveBeenCalled();

    mockUid = 'real-uid';
    useRenderAuthListener();

    expect(mockSubscribe).toHaveBeenCalledTimes(1);
  });
});
