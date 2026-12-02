import { Controller, Get } from '@nestjs/common';
import type { HealthStatusResponse } from '@tcac/contracts';

/**
 * Контроллер проверки жизнеспособности (liveness probe).
 */
@Controller('health')
export class HealthController {
  /**
   * Возвращает статус готовности API.
   *
   * @returns HealthStatusResponse контракт
   */
  @Get()
  getHealth(): HealthStatusResponse {
    return {
      status: 'ok',
      service: 'caseflow-api',
      timestamp: new Date().toISOString(),
    };
  }
}