export interface FieldValidationError {
  path: string;
  message: string;
  code: string;
}

/**
 * Ошибка валидации структуры Case-as-Code.
 */
export class CaseValidationError extends Error {
  constructor(
    message: string,
    public readonly errors: FieldValidationError[],
    public readonly rawInput?: unknown,
  ) {
    super(message);
    this.name = 'CaseValidationError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}