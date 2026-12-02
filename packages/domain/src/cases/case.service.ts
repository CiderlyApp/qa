import type { PrismaClient, ManualCase, CaseType, CaseStatus, Priority, Severity } from '@tcac/db';
import { Prisma } from '@tcac/db';
import { EntityConflictError, EntityNotFoundError, InvariantViolationError } from '../errors/domain-error.js';
import { CaseVersionService } from './case-version.service.js';

export interface CreateCaseCommand {
  projectId: string;
  externalCaseId: string;
  title: string;
  description?: string;
  type?: CaseType;
  status?: CaseStatus;
  priority?: Priority;
  severity?: Severity;
  tags?: unknown[];
  preconditions?: unknown[];
  steps?: unknown[];
  expectedResult?: string;
  links?: unknown[];
  ownerId?: string;
  sourceFileId?: string;
  lineStart?: number;
  lineEnd?: number;
  startOffset?: number;
  endOffset?: number;
  contentHash: string;
}

export interface UpdateCaseCommand {
  title?: string;
  description?: string;
  priority?: Priority;
  severity?: Severity;
  tags?: unknown[];
  preconditions?: unknown[];
  steps?: unknown[];
  expectedResult?: string;
  links?: unknown[];
  contentHash: string;
  authorId?: string;
}

export class CaseService {
  private readonly versionService: CaseVersionService;

  constructor(private readonly prisma: PrismaClient) {
    this.versionService = new CaseVersionService(prisma);
  }

  /**
   * Создает новый тест-кейс.
   *
   * Инвариант:
   * externalCaseId обязан быть уникальным внутри проекта.
   */
  public async createCase(cmd: CreateCaseCommand): Promise<ManualCase> {
    const existing = await this.prisma.manualCase.findUnique({
      where: {
        projectId_externalCaseId: {
          projectId: cmd.projectId,
          externalCaseId: cmd.externalCaseId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new EntityConflictError(
        `Case with externalCaseId '${cmd.externalCaseId}' already exists in project '${cmd.projectId}'.`,
        { projectId: cmd.projectId, externalCaseId: cmd.externalCaseId },
      );
    }

    const createdCase = await this.prisma.manualCase.create({
      data: {
        projectId: cmd.projectId,
        externalCaseId: cmd.externalCaseId,
        title: cmd.title,
        description: cmd.description,
        type: cmd.type ?? 'MANUAL',
        status: cmd.status ?? 'ACTIVE',
        priority: cmd.priority ?? 'MEDIUM',
        severity: cmd.severity ?? 'NORMAL',
        tags: (cmd.tags as Prisma.InputJsonValue) ?? [],
        preconditions: (cmd.preconditions as Prisma.InputJsonValue) ?? [],
        steps: (cmd.steps as Prisma.InputJsonValue) ?? [],
        expectedResult: cmd.expectedResult,
        links: (cmd.links as Prisma.InputJsonValue) ?? [],
        ownerId: cmd.ownerId,
        sourceFileId: cmd.sourceFileId,
        lineStart: cmd.lineStart,
        lineEnd: cmd.lineEnd,
        startOffset: cmd.startOffset,
        endOffset: cmd.endOffset,
        contentHash: cmd.contentHash,
      },
    });

    // Создаем начальную версию v1
    const v1 = await this.versionService.createVersion({
      caseId: createdCase.id,
      title: createdCase.title,
      description: createdCase.description,
      type: createdCase.type,
      status: createdCase.status,
      priority: createdCase.priority,
      severity: createdCase.severity,
      tags: cmd.tags ?? [],
      preconditions: cmd.preconditions ?? [],
      steps: cmd.steps ?? [],
      expectedResult: createdCase.expectedResult,
      links: cmd.links ?? [],
      contentHash: cmd.contentHash,
      changeType: 'created',
      authorId: cmd.ownerId,
    });

    return this.prisma.manualCase.update({
      where: { id: createdCase.id },
      data: { currentVersionId: v1.id },
    });
  }

  /**
   * Обновляет существующий кейс.
   *
   * Инвариант:
   * Нельзя напрямую редактировать архивный кейс без явного восстановления статуса.
   */
  public async updateCase(caseId: string, cmd: UpdateCaseCommand): Promise<ManualCase> {
    const existing = await this.prisma.manualCase.findUnique({
      where: { id: caseId },
    });

    if (!existing) {
      throw new EntityNotFoundError('ManualCase', caseId);
    }

    if (existing.status === 'ARCHIVED') {
      throw new InvariantViolationError(
        `Cannot update archived case '${existing.externalCaseId}'. Unarchive it first.`,
        { caseId },
      );
    }

    const updated = await this.prisma.manualCase.update({
      where: { id: caseId },
      data: {
        title: cmd.title ?? existing.title,
        description: cmd.description !== undefined ? cmd.description : existing.description,
        priority: cmd.priority ?? existing.priority,
        severity: cmd.severity ?? existing.severity,
        tags: cmd.tags
          ? (cmd.tags as Prisma.InputJsonValue)
          : ((existing.tags ?? Prisma.JsonNull) as Prisma.InputJsonValue),
        preconditions: cmd.preconditions
          ? (cmd.preconditions as Prisma.InputJsonValue)
          : ((existing.preconditions ?? Prisma.JsonNull) as Prisma.InputJsonValue),
        steps: cmd.steps
          ? (cmd.steps as Prisma.InputJsonValue)
          : ((existing.steps ?? Prisma.JsonNull) as Prisma.InputJsonValue),
        expectedResult: cmd.expectedResult !== undefined ? cmd.expectedResult : existing.expectedResult,
        links: cmd.links
          ? (cmd.links as Prisma.InputJsonValue)
          : ((existing.links ?? Prisma.JsonNull) as Prisma.InputJsonValue),
        contentHash: cmd.contentHash,
      },
    });

    // Фиксируем новую версию кейса
    const newVersion = await this.versionService.createVersion({
      caseId: updated.id,
      title: updated.title,
      description: updated.description,
      type: updated.type,
      status: updated.status,
      priority: updated.priority,
      severity: updated.severity,
      tags: updated.tags as unknown[],
      preconditions: updated.preconditions as unknown[],
      steps: updated.steps as unknown[],
      expectedResult: updated.expectedResult,
      links: updated.links as unknown[],
      contentHash: cmd.contentHash,
      changeType: 'updated',
      authorId: cmd.authorId,
    });

    return this.prisma.manualCase.update({
      where: { id: updated.id },
      data: { currentVersionId: newVersion.id },
    });
  }

  /**
   * Переводит кейс в архив.
   */
  public async archiveCase(caseId: string): Promise<ManualCase> {
    const existing = await this.prisma.manualCase.findUnique({ where: { id: caseId } });
    if (!existing) {
      throw new EntityNotFoundError('ManualCase', caseId);
    }

    return this.prisma.manualCase.update({
      where: { id: caseId },
      data: { status: 'ARCHIVED' },
    });
  }
}