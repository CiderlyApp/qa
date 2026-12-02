import { TsAstWalker } from '../ast/ts-ast-walker.js';
import type { DiscoveredTest, SourceFileContent, TestDiscoveryAdapter } from '../types.js';
import type { ParsedCase } from '@tcac/parser';

export class PlaywrightDiscoveryAdapter implements TestDiscoveryAdapter {
  public readonly framework = 'playwright';

  public canHandle(filePath: string): boolean {
    return (
      (filePath.includes('.spec.') || filePath.includes('.test.')) &&
      (filePath.endsWith('.ts') || filePath.endsWith('.js'))
    );
  }

  public discover(source: SourceFileContent, parsedCases?: ParsedCase[]): DiscoveredTest[] {
    return TsAstWalker.walk(
      source.filePath,
      source.content,
      {
        framework: 'playwright',
        testFunctionNames: new Set(['test']),
        suiteFunctionNames: new Set(['describe']),
      },
      parsedCases,
    );
  }
}