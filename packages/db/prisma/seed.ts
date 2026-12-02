import { PrismaClient, Role, Priority, Severity, CaseType, CaseStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('[Seed] Starting database seeding...');

  // 1. Создаем организацию
  const org = await prisma.organization.upsert({
    where: { slug: 'default-org' },
    update: {},
    create: {
      name: 'Default Organization',
      slug: 'default-org',
    },
  });

  // 2. Создаем системного администратора
  const user = await prisma.user.upsert({
    where: { email: 'admin@tcac.local' },
    update: {},
    create: {
      email: 'admin@tcac.local',
      name: 'QA Lead',
      passwordHash: 'argon2_dummy_hash_for_seed',
      memberships: {
        create: {
          organizationId: org.id,
          role: Role.ADMIN,
        },
      },
    },
  });

  // 3. Создаем тестовый проект
  const project = await prisma.project.upsert({
    where: {
      organizationId_key: {
        organizationId: org.id,
        key: 'AUTH',
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      key: 'AUTH',
      name: 'Authentication Service',
      description: 'Core identity and authentication platform',
    },
  });

  // 4. Создаем эталонный ManualCase
  await prisma.manualCase.upsert({
    where: {
      projectId_externalCaseId: {
        projectId: project.id,
        externalCaseId: 'AUTH-001',
      },
    },
    update: {},
    create: {
      projectId: project.id,
      externalCaseId: 'AUTH-001',
      title: 'Успешная авторизация пользователя',
      description: 'Проверка авторизации по email и паролю',
      type: CaseType.MANUAL,
      status: CaseStatus.ACTIVE,
      priority: Priority.HIGH,
      severity: Severity.MAJOR,
      ownerId: user.id,
      tags: ['auth', 'smoke'],
      preconditions: ['Пользователь зарегистрирован в системе'],
      steps: [
        { action: 'Ввести валидный email и пароль', expected: 'Поля заполнены' },
        { action: 'Нажать кнопку "Войти"', expected: 'Редирект на Dashboard' },
      ],
      expectedResult: 'Сессия создана, токен выдан',
      contentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    },
  });

  console.log('[Seed] Database seeded successfully.');
}

main()
  .catch((e: unknown) => {
    console.error('[Seed] Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });