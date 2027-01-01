import {
  deleteAccount,
  getUserProfile,
  RecentSignInRequiredError,
  signIn,
  signOut,
  signUp,
} from './authService';
import { deleteAllUserData } from './dataExportService';
import { auth } from './firebase';
import { useAppStore } from '../store/useAppStore';
import {
  isFirebaseConfigured,
  isDemoCredentials,
  signInAsDemo,
  DEMO_UID,
  DEMO_PROFILE,
} from './demoMode';

jest.mock('./demoMode', () => ({
  isFirebaseConfigured: jest.fn(() => true),
  isDemoCredentials: jest.fn(() => false),
  signInAsDemo: jest.fn(),
  DEMO_UID: 'demo-user',
  DEMO_PROFILE: {
    uid: 'demo-user',
    email: 'demo@example.com',
    displayName: 'Alex',
  },
}));

jest.mock('./firebase', () => ({
  auth: {},
  db: {},
}));

jest.mock('./dataExportService', () => ({
  deleteAllUserData: jest.fn(() => Promise.resolve()),
}));

jest.mock('./preferencesService', () => ({
  savePreferences: jest.fn(() => Promise.resolve()),
}));

// errorReporting only exists as platform variants (.web.ts / .native.ts), so
// Jest can't resolve the bare specifier. Same virtual stub useAuth.test.ts uses.
jest.mock(
  './errorReporting',
  () => ({
    initErrorReporting: () => undefined,
    captureError: () => undefined,
    identifyUser: () => undefined,
  }),
  { virtual: true },
);

jest.mock('../store/useAppStore', () => {
  const fn: any = (sel?: any) => {
    const state = {
      user: { uid: 'real-user' },
      signOut: fn.signOut,
      profile: null,
      isLoading: false,
      isAuthenticated: false,
      hasCompletedOnboarding: false,
    };
    if (!sel) return state;
    return sel(state);
  };
  fn.getState = () => ({ user: { uid: 'real-user' }, signOut: fn.signOut });
  fn.signOut = jest.fn();
  return { useAppStore: fn };
});

const mockCreateUser = jest.fn();
const mockSignIn = jest.fn();
const mockFirebaseSignOut = jest.fn();
const mockUpdateProfile = jest.fn();
const mockDeleteUser = jest.fn();
const mockSetDoc = jest.fn();
const mockGetDoc = jest.fn();

jest.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: (...args: any[]) => mockCreateUser(...args),
  signInWithEmailAndPassword: (...args: any[]) => mockSignIn(...args),
  signOut: (...args: any[]) => mockFirebaseSignOut(...args),
  updateProfile: (...args: any[]) => mockUpdateProfile(...args),
  deleteUser: (...args: any[]) => mockDeleteUser(...args),
  onAuthStateChanged: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(() => 'mock-doc'),
  setDoc: (...args: any[]) => mockSetDoc(...args),
  getDoc: (...args: any[]) => mockGetDoc(...args),
}));

describe('signUp', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (isFirebaseConfigured as jest.Mock).mockReturnValue(true);
    (isDemoCredentials as jest.Mock).mockReturnValue(false);
    mockCreateUser.mockResolvedValue({
      user: { uid: 'new-user', email: 'test@test.com' },
    });
    mockUpdateProfile.mockResolvedValue(undefined);
    mockSetDoc.mockResolvedValue(undefined);
  });

  it('creates a user account and profile', async () => {
    const user = await signUp('test@test.com', 'password123', 'Test User');

    expect(mockCreateUser).toHaveBeenCalledWith(expect.anything(), 'test@test.com', 'password123');
    expect(mockUpdateProfile).toHaveBeenCalled();
    expect(mockSetDoc).toHaveBeenCalledWith(
      'mock-doc',
      expect.objectContaining({
        uid: 'new-user',
        displayName: 'Test User',
      }),
    );
    // Email is intentionally NOT written to the users doc — it lives on the
    // Firebase Auth user only. See [[tinywins-firestore-rules-findings]].
    expect(mockSetDoc.mock.calls[0][1]).not.toHaveProperty('email');
    expect(user).not.toBeNull();
    expect(user?.uid).toBe('new-user');
  });

  it('enters demo mode when Firebase is not configured', async () => {
    (isFirebaseConfigured as jest.Mock).mockReturnValue(false);

    const user = await signUp('demo@example.com', 'password', 'Demo');

    expect(signInAsDemo).toHaveBeenCalled();
    expect(user).toBeNull();
  });

  it('enters demo mode with demo credentials', async () => {
    (isDemoCredentials as jest.Mock).mockReturnValue(true);

    const user = await signUp('demo@example.com', 'password', 'Demo');

    expect(signInAsDemo).toHaveBeenCalled();
    expect(user).toBeNull();
  });

  it('throws on Firebase auth error', async () => {
    mockCreateUser.mockRejectedValue(new Error('email-already-in-use'));

    await expect(signUp('existing@test.com', 'password123', 'User')).rejects.toThrow(
      'email-already-in-use',
    );
  });
});

describe('signIn', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (isFirebaseConfigured as jest.Mock).mockReturnValue(true);
    (isDemoCredentials as jest.Mock).mockReturnValue(false);
    mockSignIn.mockResolvedValue({
      user: { uid: 'existing-user', email: 'test@test.com' },
    });
  });

  it('signs in with email and password', async () => {
    const user = await signIn('test@test.com', 'password123');

    expect(mockSignIn).toHaveBeenCalledWith(expect.anything(), 'test@test.com', 'password123');
    expect(user).not.toBeNull();
  });

  it('enters demo mode with demo credentials', async () => {
    (isDemoCredentials as jest.Mock).mockReturnValue(true);

    const user = await signIn('demo@example.com', 'password');

    expect(signInAsDemo).toHaveBeenCalled();
    expect(user).toBeNull();
  });

  it('throws with helpful message when Firebase not configured', async () => {
    (isFirebaseConfigured as jest.Mock).mockReturnValue(false);
    (isDemoCredentials as jest.Mock).mockReturnValue(false);

    await expect(signIn('test@test.com', 'password')).rejects.toThrow(/Firebase isn't configured/);
  });

  it('throws on invalid credentials', async () => {
    mockSignIn.mockRejectedValue(new Error('invalid-credential'));

    await expect(signIn('wrong@test.com', 'wrong')).rejects.toThrow('invalid-credential');
  });
});

describe('signOut', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    const store = jest.requireMock('../store/useAppStore').useAppStore;
    store.getState = () => ({ user: { uid: 'real-user' }, signOut: store.signOut });
  });

  it('calls Firebase sign out for real users', async () => {
    (isFirebaseConfigured as jest.Mock).mockReturnValue(true);
    mockFirebaseSignOut.mockResolvedValue(undefined);

    await signOut();

    expect(mockFirebaseSignOut).toHaveBeenCalled();
  });

  it('calls store sign out for demo users', async () => {
    const store = jest.requireMock('../store/useAppStore').useAppStore;
    store.getState = () => ({ user: { uid: DEMO_UID }, signOut: store.signOut });

    await signOut();

    expect(store.signOut).toHaveBeenCalled();
    expect(mockFirebaseSignOut).not.toHaveBeenCalled();
  });
});

describe('getUserProfile', () => {
  it('returns DEMO_PROFILE for demo UID', async () => {
    const profile = await getUserProfile(DEMO_UID);

    expect(profile).toEqual(DEMO_PROFILE);
  });

  it('fetches profile from Firestore for real users', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ uid: 'real-user', displayName: 'Real User' }),
    });

    const profile = await getUserProfile('real-user');

    expect(profile).not.toBeNull();
    expect(profile?.displayName).toBe('Real User');
  });

  it('returns null when profile does not exist', async () => {
    mockGetDoc.mockResolvedValue({ exists: () => false });

    const profile = await getUserProfile('nonexistent');

    expect(profile).toBeNull();
  });
});

describe('deleteAccount', () => {
  const signedInMinutesAgo = (minutes: number) => {
    const account = {
      metadata: { lastSignInTime: new Date(Date.now() - minutes * 60_000).toUTCString() },
    };
    (auth as any).currentUser = account;
    return account;
  };
  const clearStore = useAppStore.getState().signOut;

  beforeEach(() => {
    jest.clearAllMocks();
    (isFirebaseConfigured as jest.Mock).mockReturnValue(true);
    (deleteAllUserData as jest.Mock).mockResolvedValue(undefined);
    mockDeleteUser.mockResolvedValue(undefined);
  });

  it('deletes the data, then the account, then the local session', async () => {
    const account = signedInMinutesAgo(1);
    await deleteAccount('real-user');

    const order = [deleteAllUserData as jest.Mock, mockDeleteUser, clearStore as jest.Mock].map(
      (fn) => fn.mock.invocationCallOrder[0],
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(mockDeleteUser).toHaveBeenCalledWith(account);
  });

  it('touches nothing when the sign-in is too old for Firebase to allow it', async () => {
    signedInMinutesAgo(30);
    await expect(deleteAccount('real-user')).rejects.toBeInstanceOf(RecentSignInRequiredError);
    expect(deleteAllUserData).not.toHaveBeenCalled();
    expect(mockDeleteUser).not.toHaveBeenCalled();
    expect(clearStore).not.toHaveBeenCalled();
  });

  it('only clears the local session in demo mode', async () => {
    await deleteAccount(DEMO_UID);
    expect(deleteAllUserData).not.toHaveBeenCalled();
    expect(clearStore).toHaveBeenCalled();
  });
});
