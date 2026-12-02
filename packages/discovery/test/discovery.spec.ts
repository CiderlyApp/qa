import { describe, it, expect } from 'vitest';
import { TestDiscoveryService } from '../src/discovery.service.js';
import type { ParsedCase } from '@tcac/parser';

describe('TestDiscoveryService Unit Tests', () => {
  const discovery = new TestDiscoveryService();

  /**
   * Сценарий 1: Обнаружение тестов в Vitest с вложенными describe и тегами
   */
  it('DISCOVERS nested Vitest tests and extracts tags and fullName', () => {
    const fileContent = `import { describe, it, expect } from 'vitest';

describe('Auth Module', () => {
  describe('Login Flow', () => {
    it('should log in successfully @smoke @auth', () => {
      expect(true).toBe(true);
    });

    it('should show error for invalid password', () => {
      expect(false).toBe(false);
    });
  });
});
`;

    const discovered = discovery.discoverTests({
      filePath: 'auth.spec.ts',
      content: fileContent,
    });

    expect(discovered).toHaveLength(2);

    const first = discovered[0]!;
    expect(first.name).toBe('should log in successfully @smoke @auth');
    expect(first.fullName).toBe('Auth Module > Login Flow > should log in successfully @smoke @auth');
    expect(first.tags).toContain('smoke');
    expect(first.tags).toContain('auth');
    expect(first.lineStart).toBe(5);

    const second = discovered[1]!;
    expect(second.name).toBe('should show error for invalid password');
    expect(second.fullName).toBe('Auth Module > Login Flow > should show error for invalid password');
  });

  /**
   * Сценарий 2: Связывание кейса QA:CASE с автотестом, расположенным непосредственно под ним
   */
  it('LINKS preceding QA:CASE with the following automated test', () => {
    const fileContent = `// QA:CASE:BEGIN
// {
//   "schema": "qa-case/v1",
//   "id": "AUTH-101",
//   "title": "Успешный вход",
//   "steps": [{ "action": "Ввести креды" }]
// }
// QA:CASE:END
test('successful authentication', () => {
  // test code
});
`;

    const mockParsedCase: ParsedCase = {
      status: 'valid',
      externalCaseId: 'AUTH-101',
      rawBlock: '',
      rawJson: '',
      startOffset: 0,
      endOffset: 120,
      lineStart: 1,
      lineEnd: 7, // Заканчивается на строке 7
      errors: [],
    };

    // Тест начинается на строке 8 (lineEnd + 1)
    const discovered = discovery.discoverTests(
      { filePath: 'login.test.ts', content: fileContent },
      [mockParsedCase],
    );

    expect(discovered).toHaveLength(1);
    expect(discovered[0]!.name).toBe('successful authentication');
    expect(discovered[0]!.linkedCaseId).toBe('AUTH-101');
  });

  /**
   * Сценарий 3: Обнаружение тестов Playwright с опциями тегов
   */
  it('DISCOVERS Playwright tests with tag options', () => {
    const fileContent = `import { test, expect } from '@playwright/test';

test('checkout flow', { tag: ['@fast', '@checkout'] }, async ({ page }) => {
  await page.goto('/');
});
`;

    const discovered = discovery.discoverTests({
      filePath: 'checkout.spec.ts',
      content: fileContent,
    });

    expect(discovered).toHaveLength(1);
    expect(discovered[0]!.name).toBe('checkout flow');
    expect(discovered[0]!.tags).toContain('fast');
    expect(discovered[0]!.tags).toContain('checkout');
  });

  /**
   * Сценарий 4: Обнаружение тестов Dart / Flutter
   */
  it('DISCOVERS Dart tests and groups with tags', () => {
    const fileContent = `import 'package:test/test.dart';

void main() {
  group('Payment Group', () {
    test('process card payment', () {
      expect(1, 1);
    }, tags: ['payment', 'critical']);
  });
}
`;

    const discovered = discovery.discoverTests({
      filePath: 'payment_test.dart',
      content: fileContent,
    });

    expect(discovered).toHaveLength(1);
    const item = discovered[0]!;
    expect(item.framework).toBe('dart_test');
    expect(item.name).toBe('process card payment');
    expect(item.fullName).toBe('Payment Group > process card payment');
    expect(item.tags).toContain('payment');
    expect(item.tags).toContain('critical');
  });
});