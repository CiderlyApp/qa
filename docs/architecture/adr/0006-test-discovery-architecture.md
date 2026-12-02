# ADR 0006: Обнаружение автотестов и связывание с Case-as-Code

## Статус
Принято

## Контекст
Платформе TCAC требуется обнаруживать автотесты в различных фреймворках (Vitest, Jest, Playwright, Dart test) и определять:
1. Имя теста и его полное иерархическое имя (`fullName`), включая родительские `describe` / `group`.
2. Границы в исходном коде (`lineStart`, `lineEnd`).
3. Теги теста (`tags`), извлекаемые как из названий (`@smoke`), так и из параметров конфигурации фреймворка.
4. Связь с `ManualCase`: если прямо перед тестом расположен блок `QA:CASE`, он связывается с найденным автотестом (`linkedCaseId`).

## Решение
1. **Паттерн Adapter (`TestDiscoveryAdapter`):**
   ```ts
   export interface TestDiscoveryAdapter {
     readonly framework: TestFramework;
     canHandle(filePath: string): boolean;
     discover(source: SourceFileContent, parsedCases?: ParsedCase[]): DiscoveredTest[];
   }