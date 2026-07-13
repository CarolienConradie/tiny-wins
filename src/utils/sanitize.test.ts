import { sanitizeText, sanitizeFriendCode, sanitizeDisplayName } from './sanitize';

describe('sanitizeText', () => {
  it('removes script tags', () => {
    expect(sanitizeText('<script>alert("xss")</script>hello')).toBe('hello');
  });

  it('removes HTML tags', () => {
    expect(sanitizeText('<b>bold</b> text')).toBe('bold text');
  });

  it('collapses multiple spaces', () => {
    expect(sanitizeText('too   many   spaces')).toBe('too many spaces');
  });

  it('trims whitespace', () => {
    expect(sanitizeText('  hello  ')).toBe('hello');
  });
});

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
