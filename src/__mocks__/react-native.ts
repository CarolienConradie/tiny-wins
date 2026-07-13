export const Platform = { OS: 'ios', select: (obj: any) => obj.ios ?? obj.default };
const AsyncStorage = {
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
  clear: jest.fn(() => Promise.resolve()),
};
export default AsyncStorage;
