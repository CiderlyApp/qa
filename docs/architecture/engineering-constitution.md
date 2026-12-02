# Инженерная конституция CaseFlow (Engineering Constitution)

## 1. Naming & File Conventions
* **Файлы:** kebab-case (`case-parser.service.ts`, `run-state-machine.ts`).
* **Классы, Интерфейсы, Типы:** PascalCase (`ManualCase`, `CaseParser`).
* **Функции, переменные, методы:** camelCase (`parseSourceFile`, `expectedContentHash`).
* **Константы:** UPPER_SNAKE_CASE (`DEFAULT_EXECUTION_TIMEOUT_MS`).
* **Папки:** kebab-case.

## 2. TypeScript & Type Safety
* `strict: true`, `noImplicitAny: true`, `exactOptionalPropertyTypes: true`.
* Запрещен тип `any`. Если тип действительно неизвестен — использовать `unknown` с последующим сужением через type guards или схемы Zod.
* DTO валидируются строго на входе через Zod или class-validator.

## 3. Обработка ошибок (Error Handling)
* Единая структура доменных и API-ошибок:
```json
{
  "error": {
    "code": "CASE_VERSION_CONFLICT",
    "message": "The case has been modified concurrently.",
    "details": {
      "expectedHash": "abc",
      "actualHash": "xyz"
    }
  },
  "requestId": "req-uuid"
}