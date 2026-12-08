import AsyncStorage from '@react-native-async-storage/async-storage';

export const isPublicDemo = (): boolean => process.env.EXPO_PUBLIC_DEMO === 'true';

let seedingDemo = false;

export const withDemoSeed = <T>(fn: () => T): T => {
  const previous = seedingDemo;
  seedingDemo = true;
  try {
    return fn();
  } finally {
    seedingDemo = previous;
  }
};

export const assertWritable = (operation: string): void => {
  if (isPublicDemo() && !seedingDemo) {
    throw new Error(`Public demo is read-only: ${operation}`);
  }
};

export const publicDemoStorage = {
  getItem: async (_name: string): Promise<string | null> => null,
  setItem: async (_name: string, _value: string): Promise<void> => {},
  removeItem: async (_name: string): Promise<void> => {},
};

export const getAppStorage = (): typeof AsyncStorage =>
  isPublicDemo() ? (publicDemoStorage as typeof AsyncStorage) : AsyncStorage;
