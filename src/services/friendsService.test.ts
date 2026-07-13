import { addFriendByCode, removeFriend, getFriends, getOrCreateFriendCode, FriendError } from './friendsService';

jest.mock('./firebase', () => ({
  db: {},
}));

const mockGetDoc = jest.fn();
const mockSetDoc = jest.fn();
const mockDeleteDoc = jest.fn();
const mockGetDocs = jest.fn();

jest.mock('firebase/firestore', () => {
  const runTransaction = jest.fn(async (_db: any, cb: any) => {
    const transaction = {
      get: () => mockGetDoc(),
      set: (...args: any[]) => mockSetDoc(...args),
    };
    await cb(transaction);
  });
  return {
    doc: jest.fn((...args) => `doc:${args.filter(Boolean).join('/')}`),
    getDoc: (...args: any[]) => mockGetDoc(...args),
    setDoc: (...args: any[]) => mockSetDoc(...args),
    deleteDoc: (...args: any[]) => mockDeleteDoc(...args),
    collection: jest.fn(() => 'mock-collection'),
    getDocs: (...args: any[]) => mockGetDocs(...args),
    runTransaction,
  };
});

jest.mock('../utils/date', () => ({
  todayStr: () => '2026-07-13',
}));

describe('getOrCreateFriendCode', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns existing friend code from user profile', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ friendCode: 'ABCDEF' }),
    });

    const code = await getOrCreateFriendCode('test-uid');

    expect(code).toBe('ABCDEF');
  });

  it('generates a new code when none exists', async () => {
    mockGetDoc.mockResolvedValue({ exists: () => false });

    const code = await getOrCreateFriendCode('test-uid');

    expect(code).toBeDefined();
    expect(code.length).toBe(6);
  });

  it('transaction throws after 5 attempts if all codes taken', async () => {
    mockGetDoc.mockResolvedValue({ exists: () => true, data: () => ({}) });
    // transaction will always fail because `get` returns existing doc

    await expect(getOrCreateFriendCode('test-uid'))
      .rejects.toThrow('Could not generate a unique friend code');
  });
});

describe('addFriendByCode', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    const mockExists = jest.fn();
    mockGetDoc.mockImplementation((ref: any) => {
      const refStr = String(ref);
      if (refStr.includes('friendCodes/ABCDEF')) {
        return { exists: () => true, data: () => ({ uid: 'friend-uid' }) };
      }
      if (refStr.includes('XXXXXX')) {
        return { exists: () => false };
      }
      if (refStr.includes('users/friend-uid')) {
        return {
          exists: () => true,
          data: () => ({ uid: 'friend-uid', displayName: 'Friend User' }),
        };
      }
      if (refStr.includes('friends/friend-uid') || refStr.includes('friends/my-uid')) {
        return { exists: () => false };
      }
      return { exists: () => true, data: () => ({}) };
    });
    mockSetDoc.mockResolvedValue(undefined);
  });

  it('adds friend by valid code', async () => {
    const friend = await addFriendByCode('my-uid', 'My Name', 'ABCDEF');

    expect(friend).toBeDefined();
    expect(friend.uid).toBe('friend-uid');
    expect(friend.displayName).toBe('Friend User');
    expect(mockSetDoc).toHaveBeenCalledTimes(2);
  });

  it('throws for invalid code format', async () => {
    await expect(addFriendByCode('my-uid', 'My Name', 'TOO-SHORT'))
      .rejects.toThrow(FriendError);
  });

  it('throws for non-existent code', async () => {
    await expect(addFriendByCode('my-uid', 'My Name', 'XXXXXX'))
      .rejects.toThrow('No one found');
  });

  it('throws when adding yourself', async () => {
    mockGetDoc.mockImplementation((ref: any) => {
      const refStr = String(ref);
      if (refStr.includes('friendCodes/') && refStr.includes('SELFIE')) {
        return { exists: () => true, data: () => ({ uid: 'my-uid' }) };
      }
      return { exists: () => false };
    });

    await expect(addFriendByCode('my-uid', 'My Name', 'SELFIE'))
      .rejects.toThrow('own code');
  });

  it('throws for already friends', async () => {
    mockGetDoc.mockImplementation((ref: any) => {
      const refStr = String(ref);
      if (refStr.includes('friends/friend-uid')) {
        return { exists: () => true, data: () => ({}) };
      }
      if (refStr.includes('friendCodes/ABCDEF')) {
        return { exists: () => true, data: () => ({ uid: 'friend-uid' }) };
      }
      if (refStr.includes('users/friend-uid')) {
        return { exists: () => true, data: () => ({ uid: 'friend-uid', displayName: 'Friend' }) };
      }
      return { exists: () => false };
    });

    await expect(addFriendByCode('my-uid', 'My Name', 'ABCDEF'))
      .rejects.toThrow('already friends');
  });
});

describe('removeFriend', () => {
  it('removes friendship edges from both sides', async () => {
    mockDeleteDoc.mockResolvedValue(undefined);

    await removeFriend('my-uid', 'friend-uid');

    expect(mockDeleteDoc).toHaveBeenCalledTimes(2);
  });
});

describe('getFriends', () => {
  it('returns empty list when no friends', async () => {
    mockGetDocs.mockResolvedValue({ docs: [] });

    const friends = await getFriends('my-uid');

    expect(friends).toEqual([]);
  });

  it('returns friend list', async () => {
    mockGetDocs.mockResolvedValue({
      docs: [
        {
          data: () => ({ uid: 'friend-1', displayName: 'Friend One', since: '2026-07-01T00:00:00Z' }),
        },
        {
          data: () => ({ uid: 'friend-2', displayName: 'Friend Two', since: '2026-07-05T00:00:00Z' }),
        },
      ],
    });

    const friends = await getFriends('my-uid');

    expect(friends).toHaveLength(2);
    expect(friends[0].uid).toBe('friend-1');
    expect(friends[1].displayName).toBe('Friend Two');
  });
});
