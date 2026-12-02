import { PrismaClient } from '@prisma/client';

export * from '@prisma/client';

let globalPrisma: PrismaClient | undefined;

/**
 * Создаёт или возвращает существующий синглтон PrismaClient.
 *
 * @returns Инстанс PrismaClient
 */
export function getPrismaClient(): PrismaClient {
  if (!globalPrisma) {
    globalPrisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
  }
  return globalPrisma;
}