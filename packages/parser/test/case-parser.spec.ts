import { describe, it, expect } from 'vitest';
import { CaseParserService } from '../src/case-parser.service.js';

describe('CaseParserService Unit Tests', () => {
  const parser = new CaseParserService();

  /**
   * Сценарий 1: Успешный парсинг валидного кейса в TypeScript файле
   */
  it('PARSES valid case in TypeScript file with exact coordinates', () => {
    const fileContent = `import { test } from 'vitest';

// QA:CASE:BEGIN
// {
//   "schema": "qa-case/v1",
//   "id": "AUTH-001",
//   "title": "Успешная авторизация",
//   "steps": [
//     { "action": "Ввести логин и пароль", "expected": "Поля валидны" },
//     { "action": "Нажать кнопку Войти", "expected": "Dashboard открыт" }
//   ]
// }
// QA:CASE:END

test('login test', () => {
  // test execution
});
`;

    const parsed = parser.parse({ filePath: 'auth.spec.ts', content: fileContent });

    expect(parsed).toHaveLength(1);
    const item = parsed[0]!;
    expect(item.status).toBe('valid');
    expect(item.externalCaseId).toBe('AUTH-001');
    expect(item.caseDefinition?.title).toBe('Успешная авторизация');
    expect(item.lineStart).toBe(3);
    expect(item.lineEnd).toBe(13); // Маркер // QA:CASE:END находится на 13 строке
    expect(fileContent.slice(item.startOffset, item.endOffset)).toBe(item.rawBlock);
  });

  /**
   * Сценарий 2: Несколько кейсов в одном файле (TypeScript + Dart)
   */
  it('PARSES multiple cases within a single file correctly', () => {
    const fileContent = `// First block
// QA:CASE:BEGIN
// {
//   "schema": "qa-case/v1",
//   "id": "CASE-1",
//   "title": "Case One",
//   "steps": [{ "action": "Step 1" }]
// }
// QA:CASE:END

void main() {}

// Second block
// QA:CASE:BEGIN
// {
//   "schema": "qa-case/v1",
//   "id": "CASE-2",
//   "title": "Case Two",
//   "steps": [{ "action": "Step 2" }]
// }
// QA:CASE:END
`;

    const parsed = parser.parse({ filePath: 'multi_test.dart', content: fileContent });

    expect(parsed).toHaveLength(2);
    expect(parsed[0]?.externalCaseId).toBe('CASE-1');
    expect(parsed[1]?.externalCaseId).toBe('CASE-2');
    expect(parsed[0]?.status).toBe('valid');
    expect(parsed[1]?.status).toBe('valid');
    expect(parsed[0]?.lineStart).toBe(2);
    expect(parsed[0]?.lineEnd).toBe(9);
    expect(parsed[1]?.lineStart).toBe(14); // Второй QA:CASE:BEGIN начинается на 14 строке
    expect(parsed[1]?.lineEnd).toBe(21);
  });

  /**
   * Сценарий 3: Повреждённый JSON не роняет парсер (status: invalid)
   */
  it('HANDLES malformed JSON gracefully with invalid status', () => {
    const fileContent = `// QA:CASE:BEGIN
// {
//   "schema": "qa-case/v1",
//   "id": "BROKEN-01",
//   "title": "Broken JSON Case",
//   unquoted_invalid_json: true
// }
// QA:CASE:END
`;

    const parsed = parser.parse({ filePath: 'broken.ts', content: fileContent });

    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.status).toBe('invalid');
    expect(parsed[0]?.errors[0]).toContain('JSON syntax error');
  });

  /**
   * Сценарий 4: Поддержка переводов строк CRLF (Windows)
   */
  it('HANDLES Windows CRLF line endings without offset corruption', () => {
    const crlfContent =
      '// QA:CASE:BEGIN\r\n// {\r\n//   "schema": "qa-case/v1",\r\n//   "id": "CRLF-01",\r\n//   "title": "CRLF Case",\r\n//   "steps": [{ "action": "Act" }]\r\n// }\r\n// QA:CASE:END\r\n';

    const parsed = parser.parse({ filePath: 'crlf.spec.js', content: crlfContent });

    expect(parsed).toHaveLength(1);
    const item = parsed[0]!;
    expect(item.status).toBe('valid');
    expect(item.externalCaseId).toBe('CRLF-01');
    expect(crlfContent.slice(item.startOffset, item.endOffset)).toBe(item.rawBlock);
  });

  /**
   * Сценарий 5: Поддержка UTF-8 BOM
   */
  it('HANDLES UTF-8 BOM prefix cleanly', () => {
    const bomContent =
      '\uFEFF// QA:CASE:BEGIN\n// {\n//   "schema": "qa-case/v1",\n//   "id": "BOM-01",\n//   "title": "BOM Case",\n//   "steps": [{ "action": "Act" }]\n// }\n// QA:CASE:END';

    const parsed = parser.parse({ filePath: 'bom.ts', content: bomContent });

    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.externalCaseId).toBe('BOM-01');
    expect(parsed[0]?.status).toBe('valid');
  });

  /**
   * Сценарий 6: Пропуск неподдерживаемых файлов
   */
  it('IGNORES files with unsupported extensions', () => {
    const parsed = parser.parse({ filePath: 'README.md', content: 'some text' });
    expect(parsed).toHaveLength(0);
  });
});