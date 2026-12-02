import type { PrismaClient } from '@tcac/db';
import { EntityNotFoundError } from '../errors/domain-error.js';

export interface PlanSnapshotData {
  testPlanId: string;
  testPlanName: string;
  versionNumber: number;
  commitSha: string | null;
  branch: string | null;
  createdAt: string;
  cases: Array<{
    caseId: string;
    externalCaseId: string;
    versionNumber: number;
    title: string;
    steps: unknown;
    expectedResult: string | null;
    contentHash: string;
  }>;
  automatedTests: Array<{
    id: string;
    name: string;
    fullName: string;
    framework: string;
  }>;
}

export class SnapshotService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Формирует неизменяемый снапшот перед запуском TestRun.
   *
   * Инвариант:
   * Снапшот замораживает точные версии кейсов и коммит на момент создания прогона.
   */
  public async createPlanSnapshot(
    testPlanId: string,
    commitSha: string | null = null,
    branch: string | null = null,
  ): Promise<PlanSnapshotData> {
    const plan = await this.prisma.testPlan.findUnique({
      where: { id: testPlanId },
      include: {
        items: {
          include: {
            manualCase: {
              include: {
                versions: {
                  orderBy: { versionNumber: 'desc' },
                  take: 1,
                },
              },
            },
            automatedTest: true,
          },
        },
      },
    });

    if (!plan) {
      throw new EntityNotFoundError('TestPlan', testPlanId);
    }

    const cases = plan.items
      .filter((item) => item.manualCase !== null)
      .map((item) => {
        const c = item.manualCase!;
        const currentVersion = c.versions[0];
        return {
          caseId: c.id,
          externalCaseId: c.externalCaseId,
          versionNumber: currentVersion?.versionNumber ?? 1,
          title: c.title,
          steps: c.steps,
          expectedResult: c.expectedResult,
          contentHash: c.contentHash,
        };
      });

    const automatedTests = plan.items
      .filter((item) => item.automatedTest !== null)
      .map((item) => {
        const at = item.automatedTest!;
        return {
          id: at.id,
          name: at.name,
          fullName: at.fullName,
          framework: at.framework,
        };
      });

    const lastPlanVersion = await this.prisma.testPlanVersion.findFirst({
      where: { testPlanId },
      orderBy: { versionNumber: 'desc' },
      select: { versionNumber: true },
    });

    return {
      testPlanId: plan.id,
      testPlanName: plan.name,
      versionNumber: (lastPlanVersion?.versionNumber ?? 0) + 1,
      commitSha,
      branch,
      createdAt: new Date().toISOString(),
      cases,
      automatedTests,
    };
  }
}