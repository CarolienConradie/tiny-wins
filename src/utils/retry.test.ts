import { withRetry, RetryError } from './retry';

describe('withRetry', () => {
  it('resolves on first attempt', async () => {
    const result = await withRetry(async () => 'success');
    expect(result).toBe('success');
  });

  it('retries on failure and eventually succeeds', async () => {
    let attempts = 0;
    const fn = jest.fn(async () => {
      attempts++;
      if (attempts < 3) throw new Error('temporary');
      return 'ok';
    });

    const result = await withRetry(fn);
    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('throws RetryError after max attempts', async () => {
    const fn = jest.fn(async () => { throw new Error('persistent'); });

    await expect(withRetry(fn, { maxAttempts: 2 })).rejects.toThrow(RetryError);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('respects shouldRetry callback', async () => {
    const fn = jest.fn(async () => { throw new Error('do-not-retry'); });

    await expect(withRetry(fn, {
      maxAttempts: 5,
      shouldRetry: (e) => (e as Error).message !== 'do-not-retry',
    })).rejects.toThrow(RetryError);

    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('uses exponential backoff with jitter', async () => {
    const fn = jest.fn(async () => { throw new Error('retry'); });
    const start = Date.now();

    await expect(withRetry(fn, { maxAttempts: 3, baseDelayMs: 50, maxDelayMs: 500 }))
      .rejects.toThrow(RetryError);

    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(50);
    expect(fn).toHaveBeenCalledTimes(3);
  });
});
