import { ZodError } from 'zod';
import { CaseDefinitionV1Schema, type CaseDefinitionV1 } from '../v1/case-definition.schema.js';
import { CaseValidationError, type FieldValidationError } from '../errors/validation-error.js';

export type SupportedSchemaVersion = 'qa-case/v1';

export class SchemaRegistry {
  private static readonly SUPPORTED_SCHEMAS = new Set<string>(['qa-case/v1']);

  /**
   * Проверяет, поддерживается ли указанная версия схемы.
   */
  public static isSupported(version: string): version is SupportedSchemaVersion {
    return this.SUPPORTED_SCHEMAS.has(version);
  }

  /**
   * Парсит и валидирует неизвестный JSON-объект в типизированный CaseDefinition.
   *
   * @param raw Данные после разбора JSON
   * @throws CaseValidationError с подробным списком нарушенных полей
   */
  public static validate(raw: unknown): CaseDefinitionV1 {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      throw new CaseValidationError('Invalid input: Case payload must be a JSON object', [
        { path: 'root', message: 'Payload must be a JSON object', code: 'invalid_type' },
      ], raw);
    }

    const candidate = raw as Record<string, unknown>;
    const schemaVersion = candidate.schema;

    if (typeof schemaVersion !== 'string' || !this.isSupported(schemaVersion)) {
      throw new CaseValidationError(
        `Unsupported or missing schema version: '${String(schemaVersion)}'. Supported: ${Array.from(this.SUPPORTED_SCHEMAS).join(', ')}`,
        [{ path: 'schema', message: 'Unsupported schema version', code: 'unsupported_schema' }],
        raw,
      );
    }

    try {
      return CaseDefinitionV1Schema.parse(raw);
    } catch (error) {
      if (error instanceof ZodError) {
        const fieldErrors: FieldValidationError[] = error.errors.map((e) => ({
          path: e.path.join('.'),
          message: e.message,
          code: e.code,
        }));

        throw new CaseValidationError(
          `Case validation failed for ID '${String(candidate.id ?? 'UNKNOWN')}': ${fieldErrors.map((f) => `${f.path}: ${f.message}`).join('; ')}`,
          fieldErrors,
          raw,
        );
      }
      throw error;
    }
  }
}