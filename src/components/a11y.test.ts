import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

const INTERACTIVE_COMPONENTS = ['Pressable', 'TouchableOpacity', 'TouchableHighlight'];

const collectTsxFiles = (directory: string): string[] =>
  readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return collectTsxFiles(path);
    return path.endsWith('.tsx') && !path.endsWith('.test.tsx') ? [path] : [];
  });

const sourceFiles = collectTsxFiles(join(process.cwd(), 'src'));

describe('interactive accessibility labels', () => {
  it.each(
    sourceFiles.flatMap((file) => {
      const source = readFileSync(file, 'utf8');
      const openingTags = source.match(
        /<(Pressable|TouchableOpacity|TouchableHighlight)\b[\s\S]*?(?<!=)>/g,
      );
      return (openingTags ?? []).map((tag, index) => [file, index, tag] as const);
    }),
  )('%s interactive element %i has role and label', (_file, _index, tag) => {
    expect(INTERACTIVE_COMPONENTS.some((name) => tag.startsWith(`<${name}`))).toBe(true);
    expect(tag).toMatch(/accessibilityRole=/);
    expect(tag).toMatch(/accessibilityLabel=/);
  });
});
