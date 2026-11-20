import { readFileSync } from 'fs';
import { resolve } from 'path';

const jestConfigSource = readFileSync(resolve(process.cwd(), 'jest.config.js'), 'utf8');

describe('jest coverage config', () => {
  it('instruments TSX with an explicit JSX transform', () => {
    expect(jestConfigSource).toContain("jsx: 'react-jsx'");
  });
});
