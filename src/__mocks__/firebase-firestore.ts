export const getFirestore = jest.fn();
export const doc = jest.fn(() => 'doc-ref');
export const getDoc = jest.fn(() => Promise.resolve({ exists: () => false }));
export const setDoc = jest.fn(() => Promise.resolve());
export const collection = jest.fn();
export const getDocs = jest.fn(() => Promise.resolve({ docs: [], empty: true }));
export const query = jest.fn();
export const where = jest.fn();
export const orderBy = jest.fn();
export const limit = jest.fn();
export const increment = jest.fn((n) => n);
export const runTransaction = jest.fn(async (db, cb) => {
  const transaction = {
    get: jest.fn(() => Promise.resolve({ exists: () => false })),
    set: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  return cb(transaction);
});
