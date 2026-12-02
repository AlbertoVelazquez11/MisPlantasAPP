import type { FastifyInstance } from 'fastify';
import { randomUUID } from 'node:crypto';

export function registerObservability(app: FastifyInstance): void {
  app.addHook('onRequest', async (req, reply) => {
    const rid = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
    (req as any).requestId = rid;
    reply.header('x-request-id', rid);
  });

  app.addHook('onResponse', async (req, reply) => {
    const requestId = (req as any).requestId as string | undefined;
    app.log.info({
      event: 'api.request',
      method: req.method,
      route: req.url,
      status: reply.statusCode,
      durationMs: (reply as any).elapsedTime ?? 0,
      requestId,
    });
  });

  app.setNotFoundHandler((req, reply) => {
    reply.code(404).send({
      error: {
        code: 'NOT_FOUND',
        message: `Ruta no encontrada: ${req.method} ${req.url}`,
        requestId: (req as any).requestId,
      },
    });
  });

  app.setErrorHandler((err, req, reply) => {
    let status: number = err.statusCode ?? 500;
    let code = 'INTERNAL';

    if (err.validation) {
      status = 400;
      code = 'VALIDATION_ERROR';
    } else if (err.statusCode === 404) {
      code = 'NOT_FOUND';
    }

    const requestId = (req as any).requestId;
    app.log.error({ event: 'error', code, message: err.message, requestId, stack: err.stack });

    reply.code(status).send({
      error: { code, message: err.message, requestId },
    });
  });
}
