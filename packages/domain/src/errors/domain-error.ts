/**
 * Базовый класс для всех ошибок доменного слоя TCAC.
 */
export abstract class DomainError extends Error {
  public abstract readonly code: string;

  constructor(
    message: string,
    public readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = this.constructor.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Ошибка недопустимого перехода в конечном автомате.
 */
export class InvalidStateTransitionError extends DomainError {
  public readonly code = 'INVALID_STATE_TRANSITION';

  constructor(from: string, to: string, entity = 'TestRun') {
    super(
      `Cannot transition ${entity} from state '${from}' to '${to}'. Transition is not permitted by domain rules.`,
      { from, to, entity },
    );
  }
}

/**
 * Ошибка нарушения уникальности сущности (например, дубликат externalCaseId).
 */
export class EntityConflictError extends DomainError {
  public readonly code = 'ENTITY_CONFLICT';

  constructor(message: string, details: Record<string, unknown> = {}) {
    super(message, details);
  }
}

/**
 * Ошибка обращения к несуществующей сущности.
 */
export class EntityNotFoundError extends DomainError {
  public readonly code = 'ENTITY_NOT_FOUND';

  constructor(entity: string, id: string) {
    super(`${entity} with identifier '${id}' was not found.`, { entity, id });
  }
}

/**
 * Ошибка попытки невалидной модификации (например, редактирование архивного кейса).
 */
export class InvariantViolationError extends DomainError {
  public readonly code = 'INVARIANT_VIOLATION';

  constructor(message: string, details: Record<string, unknown> = {}) {
    super(message, details);
  }
}