import type { RunStatus } from '@tcac/contracts';
import { InvalidStateTransitionError } from '../errors/domain-error.js';

/**
 * Матрица допустимых переходов конечного автомата TestRun.
 *
 * Инвариант:
 * queued   -> starting, cancelled
 * starting -> running, failed, cancelled
 * running  -> completed, failed, cancelled, timeout
 * Терминальные состояния: completed, failed, cancelled, timeout (переходы запрещены).
 */
const ALLOWED_RUN_TRANSITIONS: Record<RunStatus, readonly RunStatus[]> = {
  queued: ['starting', 'cancelled'],
  starting: ['running', 'failed', 'cancelled'],
  running: ['completed', 'failed', 'cancelled', 'timeout'],
  completed: [],
  failed: [],
  cancelled: [],
  timeout: [],
};

export class RunStateMachine {
  /**
   * Проверяет, допустим ли переход из текущего состояния в целевое.
   *
   * @param current Текущий статус
   * @param next Желаемый статус
   * @returns true, если переход разрешён
   */
  public static canTransition(current: RunStatus, next: RunStatus): boolean {
    const allowed = ALLOWED_RUN_TRANSITIONS[current];
    return allowed.includes(next);
  }

  /**
   * Выполняет переход в следующее состояние.
   * Если переход недопустим — выбрасывает InvalidStateTransitionError.
   *
   * @param current Текущий статус
   * @param next Целевой статус
   * @throws InvalidStateTransitionError
   * @returns Целевой статус при успехе
   */
  public static transition(current: RunStatus, next: RunStatus): RunStatus {
    if (!this.canTransition(current, next)) {
      throw new InvalidStateTransitionError(current, next, 'TestRun');
    }
    return next;
  }

  /**
   * Проверяет, является ли статус терминальным (завершённым).
   */
  public static isTerminal(status: RunStatus): boolean {
    return ALLOWED_RUN_TRANSITIONS[status].length === 0;
  }
}