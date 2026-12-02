import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, } from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';
/**
 * Создаёт экземпляр QA Platform API.
 *
 * HTTP-сервер здесь не запускается. Это позволяет использовать
 * экземпляр приложения как в production entrypoint, так и в тестах.
 *
 * @returns Инициализированное NestJS-приложение на Fastify.
 */
export const createApp = async () => {
    const app = await NestFactory.create(AppModule, new FastifyAdapter({
        logger: true,
    }));
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    return app;
};
