import type { DiscoveredTest, SourceFileContent, TestDiscoveryAdapter } from '../types.js';
import type { ParsedCase } from '@tcac/parser';

/**
 * Адаптер для обнаружения автотестов в Dart / Flutter (test, testWidgets, group).
 */
export class DartDiscoveryAdapter implements TestDiscoveryAdapter {
  public readonly framework = 'dart_test';

  public canHandle(filePath: string): boolean {
    return filePath.endsWith('_test.dart') || (filePath.endsWith('.dart') && filePath.includes('/test/'));
  }

  public discover(source: SourceFileContent, parsedCases: ParsedCase[] = []): DiscoveredTest[] {
    const discovered: DiscoveredTest[] = [];
    const lines = source.content.split(/\r?\n/);

    let currentGroup: string | null = null;

    // Регулярные выражения для поиска тестов Dart
    const groupRegex = /group\s*\(\s*['"]([^'"]+)['"]/;
    const testRegex = /(?:test|testWidgets)\s*\(\s*['"]([^'"]+)['"]/;
    const tagRegex = /tags\s*:\s*(?:\[([^\]]+)\]|['"]([^'"]+)['"])/;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      const lineNumber = i + 1;

      const groupMatch = groupRegex.exec(line);
      if (groupMatch && groupMatch[1]) {
        currentGroup = groupMatch[1];
      }

      const testMatch = testRegex.exec(line);
      if (testMatch && testMatch[1]) {
        const testName = testMatch[1];
        const fullName = currentGroup ? `${currentGroup} > ${testName}` : testName;

        const tags: string[] = [];
        const tagMatch = tagRegex.exec(line);
        if (tagMatch) {
          if (tagMatch[1]) {
            // tags: ['smoke', 'auth']
            const rawTags = tagMatch[1].split(',');
            for (const t of rawTags) {
              const cleaned = t.trim().replace(/['"]/g, '');
              if (cleaned) tags.push(cleaned);
            }
          } else if (tagMatch[2]) {
            tags.push(tagMatch[2]);
          }
        }

        // Связываем с QA:CASE
        const linkedCase = parsedCases.find(
          (c) => lineNumber - c.lineEnd >= 1 && lineNumber - c.lineEnd <= 3,
        );

        discovered.push({
          framework: 'dart_test',
          filePath: source.filePath,
          name: testName,
          fullName,
          lineStart: lineNumber,
          lineEnd: lineNumber, // Для Dart базовая оценка
          tags,
          linkedCaseId: linkedCase?.externalCaseId,
        });
      }
    }

    return discovered;
  }
}