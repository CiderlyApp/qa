import type { PrismaClient, CaseVersion, CaseType, CaseStatus, Priority, Severity } from '@tcac/db';
import { Prisma } from '@tcac/db';
import { EntityNotFoundError } from '../errors/domain-error.js';

export interface CreateCaseVersionInput {
  caseId: string;
  title: string;
  description?: string | null;
  type: CaseType;
  status: CaseStatus;
  priority: Priority;
  severity: Severity;
  tags: unknown[];
  preconditions: unknown[];
  steps: unknown[];
  expectedResult?: string | null;
  links: unknown[];
  contentHash: string;
  changeType?: 'created' | 'updated' | 'restored';
  authorId?: string | null;
}

export class CaseVersionService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Создает новую иммутабельную версию кейса с инкрементом versionNumber.
   */
  public async createVersion(input: CreateCaseVersionInput): Promise<CaseVersion> {
    const lastVersion = await this.prisma.caseVersion.findFirst({
      where: { caseId: input.caseId },
      orderBy: { versionNumber: 'desc' },
      select: { versionNumber: true },
    });

    const nextVersionNumber = (lastVersion?.versionNumber ?? 0) + 1;

    const snapshot = {
      title: input.title,
      description: input.description,
      type: input.type,
      status: input.status,
      priority: input.priority,
      severity: input.severity,
      tags: input.tags,
      preconditions: input.preconditions,
      steps: input.steps,
      expectedResult: input.expectedResult,
      links: input.links,
      contentHash: input.contentHash,
    } as unknown as Prisma.InputJsonValue;

    return this.prisma.caseVersion.create({
      data: {
        caseId: input.caseId,
        versionNumber: nextVersionNumber,
        title: input.title,
        description: input.description,
        type: input.type,
        status: input.status,
        priority: input.priority,
        severity: input.severity,
        tags: (input.tags as Prisma.InputJsonValue) ?? [],
        preconditions: (input.preconditions as Prisma.InputJsonValue) ?? [],
        steps: (input.steps as Prisma.InputJsonValue) ?? [],
        expectedResult: input.expectedResult,
        links: (input.links as Prisma.InputJsonValue) ?? [],
        changeType: input.changeType ?? 'updated',
        authorId: input.authorId,
        contentHash: input.contentHash,
        snapshot,
      },
    });
  }

  /**
   * Восстанавливает историческую версию кейса.
   *
   * Инвариант: Восстановление старой версии НЕ удаляет историю,
   * а создает НОВУЮ версию с changeType = "restored".
   */
  public async restoreVersion(caseId: string, targetVersionNumber: number, authorId?: string): Promise<CaseVersion> {
    const historical = await this.prisma.caseVersion.findUnique({
      where: {
        caseId_versionNumber: {
          caseId,
          versionNumber: targetVersionNumber,
        },
      },
    });

    if (!historical) {
      throw new EntityNotFoundError('CaseVersion', `${caseId}#v${targetVersionNumber}`);
    }

    return this.createVersion({
      caseId,
      title: historical.title,
      description: historical.description,
      type: historical.type,
      status: historical.status,
      priority: historical.priority,
      severity: historical.severity,
      tags: historical.tags as unknown[],
      preconditions: historical.preconditions as unknown[],
      steps: historical.steps as unknown[],
      expectedResult: historical.expectedResult,
      links: historical.links as unknown[],
      contentHash: historical.contentHash,
      changeType: 'restored',
      authorId,
    });
  }
}