import { readFileSync, readdirSync } from 'fs';
import { join, relative } from 'path';
import * as ts from 'typescript';

const srcDir = join(__dirname, '..');

const unwrapParentheses = (node: ts.Expression): ts.Expression =>
  ts.isParenthesizedExpression(node) ? unwrapParentheses(node.expression) : node;

const findUnwrappedObjectSelectors = (fileName: string, source: string): string[] => {
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const violations: string[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && node.expression.getText(sourceFile) === 'useAppStore') {
      const selector = node.arguments[0];
      if (
        selector &&
        ts.isArrowFunction(selector) &&
        !ts.isBlock(selector.body) &&
        ts.isObjectLiteralExpression(unwrapParentheses(selector.body))
      ) {
        const { line } = sourceFile.getLineAndCharacterOfPosition(selector.getStart(sourceFile));
        violations.push(`${fileName}:${line + 1}`);
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return violations;
};

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(fullPath);
    if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
      return [fullPath];
    }
    return [];
  });

describe('zustand object selectors', () => {
  it('detects an unwrapped object selector', () => {
    const source = 'useAppStore((s) => ({ user: s.user }));';
    expect(findUnwrappedObjectSelectors('sample.ts', source)).toHaveLength(1);
  });

  it('accepts an object selector wrapped in useShallow', () => {
    const source = 'useAppStore(useShallow((s) => ({ user: s.user })));';
    expect(findUnwrappedObjectSelectors('sample.ts', source)).toEqual([]);
  });

  it('accepts scalar selectors without useShallow', () => {
    const source = 'useAppStore((s) => s.user?.uid);';
    expect(findUnwrappedObjectSelectors('sample.ts', source)).toEqual([]);
  });

  it('has no unwrapped object selectors in app source', () => {
    const violations = sourceFiles(srcDir).flatMap((file) =>
      findUnwrappedObjectSelectors(relative(srcDir, file), readFileSync(file, 'utf8')),
    );

    expect(violations).toEqual([]);
  });
});
