import type { RunStatus } from '@tcac/contracts';

/**
 * Матрица допустимых переходов конечного автомата прогона тестов (Run State Machine).
 */
const ALLOWED_TRANSITIONS: Record<RunStatus, readonly RunStatus[]> = {
  queued: ['starting', 'cancelled'],
  starting: ['running', 'failed', 'cancelled'],
  running: ['completed', 'failed', 'cancelled', 'timeout'],
  completed: [],
  failed: [],
  cancelled: [],
  timeout: [],
};

/**
 * Валидирует допустимость перехода жизненного цикла TestRun.
 *
 * @param current Текущий статус
 * @param next Целевой статус
 * @returns true, если переход валиден
 */
export function isValidRunTransition(current: RunStatus, next: RunStatus): boolean {
  const allowed = ALLOWED_TRANSITIONS[current];
  return allowed.includes(next);
}