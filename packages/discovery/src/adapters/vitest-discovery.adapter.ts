import { TsAstWalker } from '../ast/ts-ast-walker.js';
import type { DiscoveredTest, SourceFileContent, TestDiscoveryAdapter } from '../types.js';
import type { ParsedCase } from '@tcac/parser';

export class VitestDiscoveryAdapter implements TestDiscoveryAdapter {
  public readonly framework = 'vitest';

  public canHandle(filePath: string): boolean {
    return (
      (filePath.includes('.spec.') || filePath.includes('.test.')) &&
      (filePath.endsWith('.ts') || filePath.endsWith('.js') || filePath.endsWith('.tsx') || filePath.endsWith('.jsx')) &&
      !filePath.includes('playwright')
    );
  }

  public discover(source: SourceFileContent, parsedCases?: ParsedCase[]): DiscoveredTest[] {
    return TsAstWalker.walk(
      source.filePath,
      source.content,
      {
        framework: 'vitest',
        testFunctionNames: new Set(['test', 'it']),
        suiteFunctionNames: new Set(['describe', 'suite']),
      },
      parsedCases,
    );
  }
}