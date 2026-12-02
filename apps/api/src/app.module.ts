import { Module } from '@nestjs/common';

import { HealthModule } from './health/health.module.js';

/**
 * Корневой модуль QA Platform API.
 *
 * Подключает функциональные модули приложения.
 */
@Module({
  imports: [HealthModule],
})
export class AppModule {}