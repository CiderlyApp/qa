import { describe, it, expect } from 'vitest';
import { RunStateMachine } from '../src/runs/run-state-machine.js';
import { InvalidStateTransitionError } from '../src/errors/domain-error.js';

describe('RunStateMachine Unit Tests', () => {
  /**
   * GIVEN прогон в статусе QUEUED
   * WHEN происходит запуск воркера (STARTING)
   * THEN переход успешно разрешен
   */
  it('ALLOWS valid transition: queued -> starting', () => {
    const next = RunStateMachine.transition('queued', 'starting');
    expect(next).toBe('starting');
  });

  /**
   * GIVEN прогон в статусе QUEUED
   * WHEN мы пытаемся напрямую завершить его (COMPLETED)
   * THEN выбрасывается InvalidStateTransitionError
   */
  it('REJECTS invalid transition: queued -> completed', () => {
    expect(() => RunStateMachine.transition('queued', 'completed')).toThrow(
      InvalidStateTransitionError,
    );
  });

  /**
   * GIVEN прогон в терминальном статусе FAILED
   * WHEN мы пытаемся перевести его в RUNNING
   * THEN переход отвергается, так как состояние терминальное
   */
  it('REJECTS any transition from terminal state: failed -> running', () => {
    expect(() => RunStateMachine.transition('failed', 'running')).toThrow(
      InvalidStateTransitionError,
    );
  });

  /**
   * GIVEN различные статусы
   * WHEN проверяется признак терминальности
   * THEN только completed, failed, cancelled, timeout считаются терминальными
   */
  it('CORRECTLY identifies terminal states', () => {
    expect(RunStateMachine.isTerminal('completed')).toBe(true);
    expect(RunStateMachine.isTerminal('failed')).toBe(true);
    expect(RunStateMachine.isTerminal('cancelled')).toBe(true);
    expect(RunStateMachine.isTerminal('timeout')).toBe(true);
    expect(RunStateMachine.isTerminal('running')).toBe(false);
    expect(RunStateMachine.isTerminal('starting')).toBe(false);
    expect(RunStateMachine.isTerminal('queued')).toBe(false);
  });
});