import { VitestDiscoveryAdapter } from './adapters/vitest-discovery.adapter.js';
import { PlaywrightDiscoveryAdapter } from './adapters/playwright-discovery.adapter.js';
import { DartDiscoveryAdapter } from './adapters/dart-discovery.adapter.js';
import type { DiscoveredTest, SourceFileContent, TestDiscoveryAdapter } from './types.js';
import type { ParsedCase } from '@tcac/parser';

export class TestDiscoveryService {
  private readonly adapters: TestDiscoveryAdapter[];

  constructor(customAdapters?: TestDiscoveryAdapter[]) {
    this.adapters = customAdapters ?? [
      new PlaywrightDiscoveryAdapter(),
      new VitestDiscoveryAdapter(),
      new DartDiscoveryAdapter(),
    ];
  }

  /**
   * Обнаруживает все автотесты в файле и связывает их с переданными ручными кейсами.
   */
  public discoverTests(source: SourceFileContent, parsedCases: ParsedCase[] = []): DiscoveredTest[] {
    for (const adapter of this.adapters) {
      if (adapter.canHandle(source.filePath)) {
        return adapter.discover(source, parsedCases);
      }
    }
    return [];
  }
}