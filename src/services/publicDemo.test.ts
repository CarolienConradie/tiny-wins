import { assertWritable, isPublicDemo, withDemoSeed } from './publicDemo';

const original = process.env.EXPO_PUBLIC_DEMO;

afterAll(() => {
  if (original === undefined) delete process.env.EXPO_PUBLIC_DEMO;
  else process.env.EXPO_PUBLIC_DEMO = original;
});

describe('public demo guard', () => {
  it('is enabled by EXPO_PUBLIC_DEMO', () => {
    process.env.EXPO_PUBLIC_DEMO = 'true';
    expect(isPublicDemo()).toBe(true);
  });

  it('blocks writes outside the seed window', () => {
    process.env.EXPO_PUBLIC_DEMO = 'true';
    expect(() => assertWritable('test')).toThrow('Public demo is read-only: test');
  });

  it('allows writes only during the seed window', () => {
    process.env.EXPO_PUBLIC_DEMO = 'true';
    withDemoSeed(() => {
      expect(() => assertWritable('seed')).not.toThrow();
    });
    expect(() => assertWritable('seed')).toThrow();
  });

  it('allows writes in normal builds', () => {
    process.env.EXPO_PUBLIC_DEMO = 'false';
    expect(() => assertWritable('normal')).not.toThrow();
  });
});
