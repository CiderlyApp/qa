import { describe, it, expect } from 'vitest';
import { SchemaRegistry } from '../src/registry/schema-registry.js';
import { CaseValidationError } from '../src/errors/validation-error.js';

describe('Case Schema v1 Validation', () => {
  /**
   * Сценарий 1: Валидный кейс со всеми полями
   */
  it('GIVEN a valid case object WHEN validated THEN returns parsed typed definition', () => {
    const valid = {
      schema: 'qa-case/v1',
      id: 'AUTH-001',
      title: 'Успешная авторизация пользователя',
      description: 'Проверка входа с корректными кредами',
      type: 'manual',
      status: 'active',
      priority: 'high',
      severity: 'major',
      tags: ['auth', 'smoke'],
      preconditions: ['Пользователь зарегистрирован'],
      steps: [
        { action: 'Ввести email и пароль', expected: 'Поля заполнены' },
        { action: 'Нажать "Войти"', expected: 'Редирект в дашборд' },
      ],
      expectedResult: 'Пользователь успешно вошел в систему',
      links: ['https://example.com/tickets/AUTH-001'],
      owner: 'qa_lead',
    };

    const result = SchemaRegistry.validate(valid);
    expect(result.id).toBe('AUTH-001');
    expect(result.steps).toHaveLength(2);
    expect(result.priority).toBe('high');
  });

  /**
   * Сценарий 2: Отсутствие обязательного поля id
   */
  it('GIVEN case without id WHEN validated THEN throws CaseValidationError', () => {
    const invalid = {
      schema: 'qa-case/v1',
      title: 'Missing ID test',
      steps: [{ action: 'Do something' }],
    };

    expect(() => SchemaRegistry.validate(invalid)).toThrow(CaseValidationError);
    try {
      SchemaRegistry.validate(invalid);
    } catch (e) {
      const err = e as CaseValidationError;
      expect(err.errors.some((f) => f.path === 'id')).toBe(true);
    }
  });

  /**
   * Сценарий 3: Неизвестные поля (strict validation)
   */
  it('GIVEN case with unexpected rogue fields WHEN validated THEN rejects extra fields', () => {
    const withExtra = {
      schema: 'qa-case/v1',
      id: 'AUTH-002',
      title: 'Extra fields case',
      steps: [{ action: 'Action 1' }],
      unexpectedField: 12345,
    };

    expect(() => SchemaRegistry.validate(withExtra)).toThrow(CaseValidationError);
  });

  /**
   * Сценарий 4: Невалидное значение enum (priority)
   */
  it('GIVEN case with invalid enum value WHEN validated THEN reports enum violation', () => {
    const badEnum = {
      schema: 'qa-case/v1',
      id: 'AUTH-003',
      title: 'Bad priority case',
      priority: 'SUPER_URGENT', // недопустимое значение
      steps: [{ action: 'Action' }],
    };

    expect(() => SchemaRegistry.validate(badEnum)).toThrow(CaseValidationError);
  });

  /**
   * Сценарий 5: Пустые шаги (должен быть минимум 1 шаг)
   */
  it('GIVEN case with empty steps array WHEN validated THEN fails min steps validation', () => {
    const noSteps = {
      schema: 'qa-case/v1',
      id: 'AUTH-004',
      title: 'No steps case',
      steps: [],
    };

    expect(() => SchemaRegistry.validate(noSteps)).toThrow(CaseValidationError);
  });

  /**
   * Сценарий 6: Неподдерживаемая версия схемы
   */
  it('GIVEN unknown schema version WHEN validated THEN throws unsupported schema error', () => {
    const unknownSchema = {
      schema: 'qa-case/v999',
      id: 'AUTH-005',
      title: 'Future schema',
      steps: [{ action: 'Action' }],
    };

    expect(() => SchemaRegistry.validate(unknownSchema)).toThrow(CaseValidationError);
    try {
      SchemaRegistry.validate(unknownSchema);
    } catch (e) {
      const err = e as CaseValidationError;
      expect(err.errors.some((f) => f.path === 'schema')).toBe(true);
    }
  });

  /**
   * Сценарий 7: Unicode, кавычки, многострочные тексты и эмодзи
   */
  it('GIVEN case with complex unicode, quotes and multiline text WHEN validated THEN handles correctly', () => {
    const unicodeCase = {
      schema: 'qa-case/v1',
      id: 'UNI-001',
      title: 'Тест с "двойными" и \'одинарными\' кавычками & эмодзи 🚀',
      description: 'Строка 1\nСтрока 2\n"Цитата внутри"',
      steps: [
        {
          action: 'Шаг с переносом\nновой строки и спецсимволами: <>&%$#@!*',
          expected: 'Ожидаемый результат: ✔ Всё прошло успешно',
        },
      ],
    };

    const result = SchemaRegistry.validate(unicodeCase);
    expect(result.title).toContain('🚀');
    expect(result.description).toContain('\n');
    expect(result.steps[0]?.action).toContain('<>&%$#@!*');
  });
});