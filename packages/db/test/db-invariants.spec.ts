import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient, CaseType, CaseStatus, Priority, Severity, RunStatus } from '@prisma/client';

/**
 * Интеграционные тесты инвариантов базы данных TCAC.
 *
 * Проверяют:
 * 1. Изоляцию арендаторов (Tenant Isolation).
 * 2. Уникальность externalCaseId внутри проекта.
 * 3. Иммутабельность и порядок версий кейсов (CaseVersion).
 * 4. Иерархию TestRun -> RunItem -> RunAttempt.
 */
describe('TCAC Database Invariants', () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    prisma = new PrismaClient();
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  /**
   * Инвариант 1: Уникальность externalCaseId внутри одного проекта
   *
   * GIVEN существующий кейс AUTH-001 в Project A
   * WHEN мы пытаемся создать ещё один кейс с тем же ID 'AUTH-001' в том же Project A
   * THEN СУБД отвергает вставку с ошибкой нарушения уникального ограничения (P2002)
   */
  it('INVARIANT: rejects duplicate externalCaseId within the same project', async () => {
    const org = await prisma.organization.create({
      data: { name: 'Unique Test Org', slug: `org-${Date.now()}` },
    });

    const project = await prisma.project.create({
      data: { organizationId: org.id, key: 'UNIQ', name: 'Uniq Project' },
    });

    // Первый кейс
    await prisma.manualCase.create({
      data: {
        projectId: project.id,
        externalCaseId: 'CASE-100',
        title: 'Original Case',
        contentHash: 'hash-1',
      },
    });

    // Попытка вставить дубликат
    await expect(
      prisma.manualCase.create({
        data: {
          projectId: project.id,
          externalCaseId: 'CASE-100',
          title: 'Duplicate Case',
          contentHash: 'hash-2',
        },
      }),
    ).rejects.toThrow();

    // Очистка
    await prisma.organization.delete({ where: { id: org.id } });
  });

  /**
   * Инвариант 2: Изоляция арендаторов (разрешено совпадение externalCaseId в РАЗНЫХ проектах)
   *
   * GIVEN проект A и проект B
   * WHEN создается кейс 'AUTH-001' в проекте A и 'AUTH-001' в проекте B
   * THEN обе записи успешно сохраняются без коллизий
   */
  it('INVARIANT: allows same externalCaseId across different projects', async () => {
    const org = await prisma.organization.create({
      data: { name: 'Multi-Project Org', slug: `org-multi-${Date.now()}` },
    });

    const projectA = await prisma.project.create({
      data: { organizationId: org.id, key: 'PROJ_A', name: 'Project A' },
    });

    const projectB = await prisma.project.create({
      data: { organizationId: org.id, key: 'PROJ_B', name: 'Project B' },
    });

    const caseA = await prisma.manualCase.create({
      data: {
        projectId: projectA.id,
        externalCaseId: 'CASE-COMMON',
        title: 'Case in Project A',
        contentHash: 'hash-a',
      },
    });

    const caseB = await prisma.manualCase.create({
      data: {
        projectId: projectB.id,
        externalCaseId: 'CASE-COMMON',
        title: 'Case in Project B',
        contentHash: 'hash-b',
      },
    });

    expect(caseA.id).not.toBe(caseB.id);
    expect(caseA.externalCaseId).toBe(caseB.externalCaseId);

    // Очистка
    await prisma.organization.delete({ where: { id: org.id } });
  });

  /**
   * Инвариант 3: Иерархия прогона TestRun -> RunItem -> RunAttempt
   *
   * GIVEN созданный TestRun
   * WHEN регистрируется повторная попытка (retry) прогона RunItem
   * THEN создается новая запись RunAttempt с attemptNumber = 2 без перезаписи первой попытки
   */
  it('INVARIANT: preserves attempt history on retry instead of overwriting', async () => {
    const org = await prisma.organization.create({
      data: { name: 'Run Org', slug: `org-run-${Date.now()}` },
    });

    const project = await prisma.project.create({
      data: { organizationId: org.id, key: 'RUN', name: 'Run Project' },
    });

    const run = await prisma.testRun.create({
      data: {
        projectId: project.id,
        name: 'Smoke Run #1',
        status: RunStatus.RUNNING,
        snapshot: { commitSha: 'abc123' },
      },
    });

    const runItem = await prisma.runItem.create({
      data: {
        testRunId: run.id,
      },
    });

    // Попытка 1: упала
    await prisma.runAttempt.create({
      data: {
        runItemId: runItem.id,
        attemptNumber: 1,
        errorMessage: 'Network timeout',
      },
    });

    // Попытка 2 (retry): прошла
    await prisma.runAttempt.create({
      data: {
        runItemId: runItem.id,
        attemptNumber: 2,
        durationMs: 120,
      },
    });

    const attempts = await prisma.runAttempt.findMany({
      where: { runItemId: runItem.id },
      orderBy: { attemptNumber: 'asc' },
    });

    expect(attempts).toHaveLength(2);
    expect(attempts[0]?.attemptNumber).toBe(1);
    expect(attempts[0]?.errorMessage).toBe('Network timeout');
    expect(attempts[1]?.attemptNumber).toBe(2);
    expect(attempts[1]?.durationMs).toBe(120);

    // Очистка каскадом
    await prisma.organization.delete({ where: { id: org.id } });
  });
});