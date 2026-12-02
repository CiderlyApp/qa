import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CaseService } from '../src/cases/case.service.js';
import { EntityConflictError, InvariantViolationError } from '../src/errors/domain-error.js';

describe('CaseService Domain Invariants', () => {
  let mockPrisma: any;
  let caseService: CaseService;

  beforeEach(() => {
    mockPrisma = {
      manualCase: {
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      caseVersion: {
        findFirst: vi.fn(),
        create: vi.fn(),
      },
    };
    caseService = new CaseService(mockPrisma);
  });

  /**
   * GIVEN существующий externalCaseId в проекте
   * WHEN вызывается createCase с тем же ID
   * THEN доменный сервис бросает EntityConflictError ДО обращения к записи в БД
   */
  it('REJECTS duplicate externalCaseId within the same project', async () => {
    mockPrisma.manualCase.findUnique.mockResolvedValue({ id: 'existing-uuid' });

    await expect(
      caseService.createCase({
        projectId: 'proj-1',
        externalCaseId: 'AUTH-001',
        title: 'Duplicate Auth Case',
        contentHash: 'hash-abc',
      }),
    ).rejects.toThrow(EntityConflictError);
  });

  /**
   * GIVEN кейс в статусе ARCHIVED
   * WHEN предпринимается попытка обновить поля кейса
   * THEN доменный сервис запрещает редактирование с InvariantViolationError
   */
  it('REJECTS editing an ARCHIVED case without explicit unarchive', async () => {
    mockPrisma.manualCase.findUnique.mockResolvedValue({
      id: 'case-uuid',
      status: 'ARCHIVED',
      externalCaseId: 'AUTH-999',
    });

    await expect(
      caseService.updateCase('case-uuid', {
        title: 'New Title',
        contentHash: 'hash-new',
      }),
    ).rejects.toThrow(InvariantViolationError);
  });
});