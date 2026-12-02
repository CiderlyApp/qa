import type { PrismaClient, TestRun, RunStatus } from '@tcac/db';
import { EntityNotFoundError } from '../errors/domain-error.js';
import { RunStateMachine } from './run-state-machine.js';
import { SnapshotService } from '../snapshots/snapshot.service.js';

export interface CreateRunCommand {
  projectId: string;
  name: string;
  testPlanId?: string;
  environmentId?: string;
  triggeredById?: string;
  commitSha?: string;
  branch?: string;
}

export class RunService {
  private readonly snapshotService: SnapshotService;

  constructor(private readonly prisma: PrismaClient) {
    this.snapshotService = new SnapshotService(prisma);
  }

  /**
   * Создает новый TestRun в статусе QUEUED и замораживает Snapshot.
   */
  public async createRun(cmd: CreateRunCommand): Promise<TestRun> {
    let snapshotJson = {};

    if (cmd.testPlanId) {
      snapshotJson = await this.snapshotService.createPlanSnapshot(
        cmd.testPlanId,
        cmd.commitSha ?? null,
        cmd.branch ?? null,
      );
    }

    return this.prisma.testRun.create({
      data: {
        projectId: cmd.projectId,
        name: cmd.name,
        testPlanId: cmd.testPlanId,
        status: 'QUEUED',
        environmentId: cmd.environmentId,
        triggeredById: cmd.triggeredById,
        commitSha: cmd.commitSha,
        branch: cmd.branch,
        snapshot: snapshotJson,
      },
    });
  }

  /**
   * Изменяет состояние TestRun с проверкой через RunStateMachine.
   */
  public async changeStatus(runId: string, nextStatus: RunStatus): Promise<TestRun> {
    const run = await this.prisma.testRun.findUnique({
      where: { id: runId },
      select: { id: true, status: true },
    });

    if (!run) {
      throw new EntityNotFoundError('TestRun', runId);
    }

    // Приведение к RunStatus из contracts и валидация через StateMachine
    const validatedNext = RunStateMachine.transition(
      run.status.toLowerCase() as any,
      nextStatus.toLowerCase() as any,
    ).toUpperCase() as RunStatus;

    const dataToUpdate: Record<string, unknown> = {
      status: validatedNext,
    };

    if (validatedNext === 'RUNNING') {
      dataToUpdate.startedAt = new Date();
    } else if (RunStateMachine.isTerminal(nextStatus.toLowerCase() as any)) {
      dataToUpdate.completedAt = new Date();
    }

    return this.prisma.testRun.update({
      where: { id: runId },
      data: dataToUpdate,
    });
  }
}