import { sanitizeFriendCode, sanitizeDisplayName } from './sanitize';

describe('sanitizeFriendCode', () => {
  it('uppercases and removes invalid chars', () => {
    expect(sanitizeFriendCode('abc123!@#')).toBe('ABC123');
  });

  it('trims spaces', () => {
    expect(sanitizeFriendCode('  ABC123  ')).toBe('ABC123');
  });
});

describe('sanitizeDisplayName', () => {
  it('removes angle brackets', () => {
    expect(sanitizeDisplayName('<script>alert</script>')).toBe('scriptalert/script');
  });

  it('trims and limits length', () => {
    expect(sanitizeDisplayName('a'.repeat(100)).length).toBe(50);
  });
});
