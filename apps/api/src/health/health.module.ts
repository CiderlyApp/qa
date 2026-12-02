import { Module } from '@nestjs/common';

import { HealthController } from './health.controller.js';

/**
 * Модуль проверки состояния API.
 */
@Module({
  controllers: [HealthController],
})
export class HealthModule {}