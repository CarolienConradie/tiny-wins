import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const source = readFileSync(join(__dirname, 'aiService.ts'), 'utf8');

describe('aiService client-side key exposure', () => {
  it('never reads a public Anthropic key from the environment', () => {
    expect(source).not.toMatch(/EXPO_PUBLIC_ANTHROPIC_API_KEY/);
  });

  it('never calls the Anthropic Messages API directly', () => {
    expect(source).not.toMatch(/api\.anthropic\.com/);
    expect(source).not.toMatch(/x-api-key/);
    expect(source).not.toMatch(/anthropic-dangerous-direct-browser-access/);
  });
});
